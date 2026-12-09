// Screen logic of the app. Data lives in localStorage; DataStore owns its format.
const t = I18N.t;
const escapeHtml = DataStore.escapeHtml;

const COMMANDMENT_NUMBERS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
// Stored values of the capital sin field, in the order of KKK 1866.
// They stay in Polish for compatibility with old data; only the labels changed.
const CARDINAL_VALUES = GuideData.ROOTS.map(root => root.value);

const loaded = DataStore.loadEntries(localStorage);
let sins = loaded.entries;
// Confession log: [{date: 'YYYY-MM-DD', penanceDone: true | false | null}].
let confessions = DataStore.loadConfessions(localStorage);
let settings = DataStore.loadSettings(localStorage);
// Entries the user revealed while content is hidden; kept only until the page closes.
const revealedIds = new Set();

// Another open tab may have changed the settings (e.g. turned encryption on), so a change starts
// from what is stored, not from this tab's copy.
function updateSettings(changes) {
    settings = { ...DataStore.loadSettings(localStorage), ...changes };
    DataStore.saveSettings(localStorage, settings);
}

// True when another tab turned encryption on after this tab started.
function encryptionTurnedOnElsewhere() {
    return !settings.encrypted && DataStore.loadSettings(localStorage).encrypted;
}

function isContentHidden(sin) {
    return settings.hideContent && !revealedIds.has(String(sin.id));
}

// Description for the list and the confession: hidden, erased after confession, or the text.
function descriptionHtml(sin) {
    if (sin.redacted) return `<em>${t('privacy.redacted')}</em>`;
    return isContentHidden(sin) ? hiddenContentHtml(sin) : escapeHtml(sin.description);
}

function hiddenContentHtml(sin) {
    return `<em>${t('privacy.hidden')}</em> <button type="button" class="btn btn-small" data-action="reveal" data-id="${escapeHtml(sin.id)}">${t('privacy.show')}</button>`;
}

function revealEntry(sinId) {
    revealedIds.add(String(sinId));
    updateSinsList();
    if (generatedConfessionIds !== null) generateConfession();
}

function setHideContent(hide) {
    updateSettings({ hideContent: hide });
    revealedIds.clear();
    updateSinsList();
    if (generatedConfessionIds !== null) generateConfession();
}

// Encryption (point i2). With encryption on, entries and confessions are stored only under
// ENCRYPTED_KEY; the key exists only in memory after the user unlocks.
const ENCRYPTED_KEY = 'sins.enc';
let vaultKey = null;
let encryptedSaveQueue = Promise.resolve();

function saveSins() {
    if (settings.encrypted) {
        saveEncrypted();
    } else if (!encryptionTurnedOnElsewhere()) {
        DataStore.saveEntries(localStorage, sins);
    }
}

function saveConfessions() {
    if (settings.encrypted) {
        saveEncrypted();
    } else if (!encryptionTurnedOnElsewhere()) {
        DataStore.saveConfessions(localStorage, confessions);
    }
}

// Another tab changed the settings or the encrypted data. This tab's copy in memory is out of date,
// and saving it would undo that change, so start again from what is stored.
function reloadWhenChangedElsewhere(event) {
    if (event.key === null || event.key === DataStore.KEYS.settings || event.key === ENCRYPTED_KEY) {
        location.reload();
    }
}

function encryptedState() {
    return JSON.stringify({ sins, confessions });
}

// Saves run one after another, so an older state never overwrites a newer one.
function saveEncrypted() {
    if (!vaultKey) return encryptedSaveQueue;
    encryptedSaveQueue = encryptedSaveQueue
        .then(async () => {
            // Encryption may have been turned off while this save waited in the queue.
            if (!vaultKey) return;
            const payload = await Vault.encrypt(vaultKey, encryptedState());
            localStorage.setItem(ENCRYPTED_KEY, JSON.stringify(payload));
        })
        .catch(() => showError(t('vault.saveFailed')));
    return encryptedSaveQueue;
}

function showUnlockScreen() {
    document.getElementById('unlock-screen').hidden = false;
    document.getElementById('unlock-password').focus();
}

async function unlockVault(event) {
    event.preventDefault();
    const input = document.getElementById('unlock-password');
    const error = document.getElementById('unlock-error');
    error.textContent = '';
    try {
        const payload = JSON.parse(localStorage.getItem(ENCRYPTED_KEY));
        const result = await Vault.unlock(input.value, payload);
        const data = JSON.parse(result.plaintext);
        sins = DataStore.normalizeEntries(Array.isArray(data.sins) ? data.sins : []).entries;
        confessions = DataStore.normalizeConfessions(data.confessions);
        vaultKey = result.vaultKey;
        document.getElementById('unlock-screen').hidden = true;
        updateDisplay();
        updateEncryptionSettings();
    } catch (unlockError) {
        error.textContent = t('vault.wrongPassword');
    }
    input.value = '';
}

function forgotPassword() {
    alert(t('vault.forgotExplain'));
    const word = t('backup.clearWord');
    if (prompt(t('backup.clearPrompt', { word })) !== word) return;
    localStorage.removeItem(ENCRYPTED_KEY);
    updateSettings({ encrypted: false });
    sins = [];
    confessions = [];
    saveSins();
    saveConfessions();
    document.getElementById('unlock-screen').hidden = true;
    updateDisplay();
    updateEncryptionSettings();
}

function updateEncryptionSettings() {
    document.getElementById('encryption-settings').hidden = !Vault.isAvailable();
    document.getElementById('enable-encryption-form').hidden = settings.encrypted;
    document.getElementById('encryption-on').hidden = !settings.encrypted;
}

async function enableEncryption(event) {
    event.preventDefault();
    const password = document.getElementById('vault-password').value;
    const repeat = document.getElementById('vault-repeat').value;
    if (password.length < Vault.MINIMUM_PASSWORD_LENGTH) {
        showError(t('vault.tooShort', { length: Vault.MINIMUM_PASSWORD_LENGTH }));
        return;
    }
    if (password !== repeat) {
        showError(t('vault.mismatch'));
        return;
    }
    if (!document.getElementById('vault-exported').checked) {
        showError(t('vault.needExport'));
        return;
    }
    try {
        const state = encryptedState();
        const payload = await Vault.encrypt(await Vault.createKey(password), state);
        // The plain copy is removed only after the encrypted copy is proven to open.
        const check = await Vault.unlock(password, payload);
        if (check.plaintext !== state) throw new Error('verification failed');
        localStorage.setItem(ENCRYPTED_KEY, JSON.stringify(payload));
        vaultKey = check.vaultKey;
        updateSettings({ encrypted: true });
        // Entries saved during key derivation went to the plain copy; encrypt the current state again.
        await saveEncrypted();
        localStorage.removeItem(DataStore.KEYS.entries);
        localStorage.removeItem(DataStore.KEYS.confessions);
        document.getElementById('enable-encryption-form').reset();
        updateEncryptionSettings();
        showSuccess(t('vault.enabled'));
    } catch (enableError) {
        showError(t('vault.enableFailed'));
    }
}

async function disableEncryption() {
    if (!confirm(t('vault.confirmDisable'))) return;
    await encryptedSaveQueue;
    // Plain data first: if the page closes midway, the encrypted copy is still there.
    DataStore.saveEntries(localStorage, sins);
    DataStore.saveConfessions(localStorage, confessions);
    updateSettings({ encrypted: false });
    localStorage.removeItem(ENCRYPTED_KEY);
    vaultKey = null;
    updateEncryptionSettings();
    showSuccess(t('vault.disabled'));
}

// The calendar day of the user, like the date field of an entry.
function localDateString(date = new Date()) {
    const pad = number => String(number).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function findSin(sinId) {
    return sins.find(sin => String(sin.id) === String(sinId));
}

function showStorageError() {
    if (!loaded.error) return;
    const box = document.getElementById('storage-error');
    box.textContent = t('storage.unreadable', { key: loaded.backupKey });
    box.hidden = false;
}

function commandmentName(number) {
    if (!number) return '';
    const key = `commandment.${number}`;
    const name = t(key);
    return name === key ? t('commandment.fallback', { number }) : name;
}

function cardinalName(value) {
    const key = `cardinal.${value}`;
    const name = t(key);
    return name === key ? value : name;
}

function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString(I18N.locale());
}

function filterByPeriod(list, period) {
    if (period === 'all') return list;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - parseInt(period, 10));
    return list.filter(sin => new Date(sin.date) >= cutoffDate);
}

// Fills the commandment and capital sin selects; keeps the current choice across language changes.
function fillFormOptions() {
    fillSelect(document.getElementById('sin-commandment'), COMMANDMENT_NUMBERS, commandmentName);
    fillSelect(document.getElementById('sin-cardinal'), CARDINAL_VALUES, cardinalName);
    fillSelect(document.getElementById('sin-kind'), DataStore.KINDS, kind => t(`kind.${kind}`));
}

function fillSelect(select, values, labelFor) {
    const chosen = select.value;
    select.querySelectorAll('option:not([value=""])').forEach(option => option.remove());
    values.forEach(value => select.add(new Option(labelFor(value), value)));
    select.value = chosen;
}

// Tabs
function showTab(tabName) {
    document.querySelectorAll('.tab-section').forEach(section => section.classList.remove('active'));
    document.querySelectorAll('.tab').forEach(tab => tab.classList.toggle('active', tab.dataset.tab === tabName));
    document.getElementById(tabName).classList.add('active');

    if (tabName === 'statystyki') {
        updatePatterns();
    } else if (tabName === 'backup') {
        updateDataInfo();
    } else if (tabName === 'lista') {
        updateSinsList();
    }
}

// Collapsible sections in the guide and in "About"; only one is open at a time.
function toggleGuideSection(sectionId) {
    const content = document.getElementById(sectionId);
    const header = document.querySelector(`[data-toggle="${sectionId}"]`);
    const wasOpen = content.classList.contains('active');

    document.querySelectorAll('.guide-content').forEach(section => section.classList.remove('active'));
    document.querySelectorAll('[data-toggle]').forEach(button => {
        button.setAttribute('aria-expanded', 'false');
        button.querySelector('.arrow').textContent = '▼';
    });

    if (!wasOpen) {
        content.classList.add('active');
        header.setAttribute('aria-expanded', 'true');
        header.querySelector('.arrow').textContent = '▲';
    }
}

// Guide: commandments rendered from GuideData.
const MATTER_COLUMN_CLASS = { grave: 'sin-heavy', depends: 'sin-depends', light: 'sin-light-matter' };

function itemText(item) {
    return I18N.getLanguage() === 'en' ? item.en : item.pl;
}

function itemNote(item) {
    return I18N.getLanguage() === 'en' ? item.noteEn : item.notePl;
}

function guideItemHtml(item) {
    const reference = item.kkk ? ` <span class="kkk-ref">${t('guide.kkk')} ${escapeHtml(item.kkk)}</span>` : '';
    const tip = item.tip ? ` <span class="tip-badge" title="${escapeHtml(t('guide.tipTitle'))}">${t('guide.tip')}</span>` : '';
    const note = itemNote(item) ? `<small class="item-note">${escapeHtml(itemNote(item))}</small>` : '';
    return `<li>${escapeHtml(itemText(item))}${reference}${tip}${note}</li>`;
}

function guideColumnsHtml(items) {
    return GuideData.MATTERS.map(matter => {
        const itemsOfMatter = items.filter(item => item.matter === matter);
        if (itemsOfMatter.length === 0) return '';
        return `
            <div class="sin-category ${MATTER_COLUMN_CLASS[matter]}">
                <h5>${t(`guide.column.${matter}`)}</h5>
                <ul>${itemsOfMatter.map(guideItemHtml).join('')}</ul>
            </div>`;
    }).join('');
}

function rootSignHtml(sign) {
    const reference = sign.kkk ? ` <span class="kkk-ref">${t('guide.kkk')} ${escapeHtml(sign.kkk)}</span>` : '';
    const judgedAt = sign.commandment ? ` <span class="kkk-ref">(${t('guide.judgedAt', { number: sign.commandment })})</span>` : '';
    const tip = sign.tip ? ` <span class="tip-badge" title="${escapeHtml(t('guide.tipTitle'))}">${t('guide.tip')}</span>` : '';
    const note = itemNote(sign) ? `<small class="item-note">${escapeHtml(itemNote(sign))}</small>` : '';
    return `<li>${escapeHtml(itemText(sign))}${reference}${judgedAt}${tip}${note}</li>`;
}

function renderRoots() {
    document.getElementById('guide-roots').innerHTML = GuideData.ROOTS.map(root => {
        const note = itemNote(root) ? `<div class="guide-box">${escapeHtml(itemNote(root))}</div>` : '';
        return `
            <div class="guide-section">
                <button class="guide-header" data-toggle="${root.sectionId}" aria-expanded="false">
                    <span>🌱 ${escapeHtml(cardinalName(root.value))}</span>
                    <span class="arrow" aria-hidden="true">▼</span>
                </button>
                <div id="${root.sectionId}" class="guide-content">
                    <div class="guide-box">${escapeHtml(itemText(root))}</div>
                    ${note}
                    <div class="sin-category sin-root">
                        <h5>${t('guide.signs')}</h5>
                        <ul>${root.signs.map(rootSignHtml).join('')}</ul>
                    </div>
                </div>
            </div>`;
    }).join('');
}

function renderGuide() {
    const container = document.getElementById('guide-commandments');
    container.innerHTML = GuideData.COMMANDMENTS.map(commandment => {
        const sectionId = `przykazanie${commandment.number}`;
        const notes = (commandment.notes || []).map(note => `<div class="guide-box">${escapeHtml(note[I18N.getLanguage()] || note.pl)}</div>`);
        if (commandment.temptationNote) notes.unshift(`<div class="guide-box">${t('guide.temptation')}</div>`);
        return `
            <div class="guide-section">
                <button class="guide-header" data-toggle="${sectionId}" aria-expanded="false">
                    <span>${escapeHtml(commandmentName(commandment.number))}</span>
                    <span class="arrow" aria-hidden="true">▼</span>
                </button>
                <div id="${sectionId}" class="guide-content">
                    ${notes.join('')}
                    <div class="sin-type matter-columns">${guideColumnsHtml(commandment.items)}</div>
                </div>
            </div>`;
    }).join('');
}

// Examination: the entry form opens on request, so finishing without an entry is as easy as writing one.
const SEVERITIES_WITH_COUNT = ['ciężki', 'wątpliwy'];

function positiveIntegerOrNull(text) {
    const number = Number(text);
    return Number.isInteger(number) && number > 0 ? number : null;
}

// KKK 1459: what to return or repair. Empty fields mean nothing to repair.
function repairFromForm() {
    const whom = document.getElementById('repair-whom').value.trim();
    const what = document.getElementById('repair-what').value.trim();
    return whom || what ? { whom, what, status: 'todo' } : null;
}

function chosenSeverity() {
    return checkedAnswer('severity') || '';
}

// The count is a hint for the confessor about grave sins, so it shows only for grave or doubtful entries.
function updateCountVisibility() {
    document.getElementById('count-group').hidden = !SEVERITIES_WITH_COUNT.includes(chosenSeverity());
}

function openEntryForm() {
    document.getElementById('exam-start').hidden = true;
    document.getElementById('sin-form').hidden = false;
    document.getElementById('sin-date').value = localDateString();
    document.getElementById('sin-description').focus();
}

// Closing the form forgets everything in it, also the suggestion it would have saved.
function closeEntryForm() {
    const form = document.getElementById('sin-form');
    form.reset();
    form.hidden = true;
    form.querySelectorAll('details').forEach(details => { details.open = false; });
    document.getElementById('exam-start').hidden = false;
    document.getElementById('verification-result').innerHTML = '';
    lastSuggestion = null;
    pendingCheck = null;
    autoFilled = { commandment: null, cardinal: null };
    updateCheckQuestions();
    updateCountVisibility();
}

function finishWithoutEntry() {
    closeEntryForm();
    showSuccess(t('exam.finished'));
}

function handleSinFormSubmit(event) {
    event.preventDefault();

    const severity = chosenSeverity();
    const item = selectedGuideItem();
    sins.push({
        ...DataStore.V2_DEFAULTS,
        id: Date.now(),
        description: document.getElementById('sin-description').value,
        date: document.getElementById('sin-date').value || localDateString(),
        severity,
        commandment: document.getElementById('sin-commandment').value,
        cardinal: document.getElementById('sin-cardinal').value,
        context: document.getElementById('sin-context').value,
        confessed: false,
        createdAt: new Date().toISOString(),
        checkResult: checkResultFor(severity),
        kind: document.getElementById('sin-kind').value || null,
        count: SEVERITIES_WITH_COUNT.includes(severity) ? positiveIntegerOrNull(document.getElementById('sin-count').value) : null,
        resolution: document.getElementById('sin-resolution').value.trim() || null,
        repair: repairFromForm(),
        guideItemId: item ? item.id : null,
    });
    saveSins();
    closeEntryForm();
    updateDisplay();
    // KKK 1385, 1415, 1457: said once, quietly, right where a grave sin is recorded.
    showSuccess(severity === 'ciężki' ? `${t('add.saved')} ${t('confession.graveWarning')}` : t('add.saved'));
}

// Check
// The latest result of "Help me assess", or null. It goes into the entry only through "Use this suggestion".
let lastSuggestion = null;
// The suggestion that the entry being written will carry, or null.
let pendingCheck = null;
// Values that a guide item filled in. A later item may replace them, but never a value that the user chose.
let autoFilled = { commandment: null, cardinal: null };

const SUGGESTION_STYLE = {
    grave: 'result-sin',
    venial: 'result-venial',
    doubtful: 'result-uncertain',
    'venial-or-none': 'result-venial',
};

function checkedAnswer(name) {
    return document.querySelector(`input[name="${name}"]:checked`)?.value;
}

function selectedGuideItem() {
    return GuideData.findItem(document.getElementById('check-item').value);
}

// A guide item gives the matter. Question 5 stays only for "depends" items.
function updateCheckQuestions() {
    const item = selectedGuideItem();
    document.getElementById('matter-question').hidden = Boolean(item) && item.matter !== 'depends';
}

function fillIfNotChosen(selectId, field, value) {
    const select = document.getElementById(selectId);
    const chosenByUser = select.value !== '' && select.value !== autoFilled[field];
    if (chosenByUser) return;
    select.value = value;
    autoFilled[field] = select.value || null;
}

// The guide item says which commandment and root the entry is about.
function fillFromGuideItem(item) {
    fillIfNotChosen('sin-commandment', 'commandment', item ? item.commandment : '');
    fillIfNotChosen('sin-cardinal', 'cardinal', item && item.root ? item.root : '');
}

function handleGuideItemChange() {
    updateCheckQuestions();
    fillFromGuideItem(selectedGuideItem());
}

function fillCheckItems() {
    const select = document.getElementById('check-item');
    const chosen = select.value;
    select.querySelectorAll('optgroup').forEach(group => group.remove());
    GuideData.COMMANDMENTS.forEach(commandment => {
        const group = document.createElement('optgroup');
        group.label = commandmentName(commandment.number);
        commandment.items.forEach(item => {
            const label = item.tip ? `${itemText(item)} (${t('guide.tip')})` : itemText(item);
            group.appendChild(new Option(label, item.id));
        });
        select.appendChild(group);
    });
    select.value = chosen;
    updateCheckQuestions();
}

function verifyAction() {
    const resultContainer = document.getElementById('verification-result');
    const item = selectedGuideItem();
    const matter = item && item.matter !== 'depends' ? item.matter : checkedAnswer('matter');
    const result = Decision.suggest({
        consciousness: checkedAnswer('consciousness'),
        freedom: checkedAnswer('freedom'),
        knowledge: checkedAnswer('knowledge'),
        consent: checkedAnswer('consent'),
        matter,
    });
    if (!result) {
        resultContainer.innerHTML = `<div class="result result-uncertain">${t('check.answerAll')}</div>`;
        return;
    }

    lastSuggestion = result;
    resultContainer.innerHTML = `
        <div class="result ${SUGGESTION_STYLE[result.suggestion]}">
            ${t(`suggestion.${result.suggestion}.title`)}
            <p class="result-disclaimer">${t(`suggestion.${result.suggestion}.details`)}</p>
            <button type="button" class="btn" id="use-suggestion">${t('check.useSuggestion')}</button>
        </div>
    `;
    document.getElementById('use-suggestion').addEventListener('click', useSuggestion);
}

// Puts the suggested severity into the form; the user may still choose another one.
function useSuggestion() {
    if (!lastSuggestion) return;
    pendingCheck = lastSuggestion;
    document.querySelector(`input[name="severity"][value="${pendingCheck.severity}"]`).checked = true;
    updateCountVisibility();
    document.getElementById('check-panel').open = false;
    document.querySelector('.severity-choice').scrollIntoView({ block: 'center' });
}

// Stored with the entry. "overridden" says the user chose another severity than suggested.
function checkResultFor(chosen) {
    if (!pendingCheck) return null;
    return {
        suggestion: pendingCheck.suggestion,
        matter: pendingCheck.matter,
        knowledge: pendingCheck.knowledge,
        consent: pendingCheck.consent,
        overridden: chosen !== pendingCheck.severity,
    };
}

// Severity values: 'ciężki' and 'powszedni' from v1, 'wątpliwy' from v2.
const SEVERITY_VIEW = {
    'ciężki': { itemClass: 'serious', badgeClass: 'severity-serious', badge: 'severity.graveBadge', icon: '🔴', exportKey: 'export.grave', order: 0 },
    'wątpliwy': { itemClass: 'doubtful', badgeClass: 'severity-doubtful', badge: 'severity.doubtfulBadge', icon: '🟠', exportKey: 'export.doubtful', order: 1 },
    powszedni: { itemClass: 'venial', badgeClass: 'severity-venial', badge: 'severity.venialBadge', icon: '🟡', exportKey: 'export.venial', order: 2 },
};

function severityView(severity) {
    return SEVERITY_VIEW[severity] || SEVERITY_VIEW.powszedni;
}

// List
function updateSinsList() {
    const container = document.getElementById('sins-list');
    const periodFilter = document.getElementById('filter-period').value;
    const confessedFilter = document.getElementById('filter-confessed').value;

    let filteredSins = filterByPeriod([...sins], periodFilter);
    if (confessedFilter === 'confessed') {
        filteredSins = filteredSins.filter(sin => sin.confessed);
    } else if (confessedFilter === 'unconfessed') {
        filteredSins = filteredSins.filter(sin => !sin.confessed);
    }

    filteredSins.sort((a, b) => new Date(b.date) - new Date(a.date));

    if (filteredSins.length === 0) {
        container.innerHTML = `<p>${t('list.empty')}</p>`;
        return;
    }

    let html = '';
    filteredSins.forEach(sin => {
        const view = severityView(sin.severity);
        html += `
            <div class="sin-item ${view.itemClass} ${sin.confessed ? 'confessed' : ''}">
                <div class="sin-header">
                    <span class="sin-severity ${view.badgeClass}">${t(view.badge)}</span>
                    <span>${escapeHtml(formatDate(sin.date))}</span>
                </div>
                <div class="sin-description">${descriptionHtml(sin)}</div>
                <div class="sin-details">
                    ${sin.commandment ? `<strong>${t('list.commandmentLabel')}</strong> ${escapeHtml(commandmentName(sin.commandment))}<br>` : ''}
                    ${sin.cardinal ? `<strong>${t('list.cardinalLabel')}</strong> <span class="root-tag">${escapeHtml(cardinalName(sin.cardinal))}</span><br>` : ''}
                    ${sin.kind ? `<strong>${t('list.kindLabel')}</strong> ${escapeHtml(t(`kind.${sin.kind}`))}<br>` : ''}
                    ${sin.count ? `<strong>${t('list.countLabel')}</strong> ${escapeHtml(sin.count)}<br>` : ''}
                    ${sin.context && !isContentHidden(sin) ? `<strong>${t('list.contextLabel')}</strong> ${escapeHtml(sin.context)}<br>` : ''}
                    ${sin.resolution && !isContentHidden(sin) ? `<strong>${t('list.resolutionLabel')}</strong> ${escapeHtml(sin.resolution)}<br>` : ''}
                    ${sin.repair ? `<strong>${t('list.repairLabel')}</strong> ${isContentHidden(sin) ? '' : escapeHtml(repairText(sin.repair))} (${t(sin.repair.status === 'done' ? 'list.repairDone' : 'list.repairTodo')})<br>` : ''}
                    <strong>${t('list.statusLabel')}</strong> ${sin.confessed ? t('list.confessedOne') : t('list.unconfessedOne')}
                </div>
                <div class="sin-actions">
                    <button class="btn btn-small" data-action="toggle-confessed" data-id="${escapeHtml(sin.id)}">${sin.confessed ? t('list.undoConfessed') : t('list.markConfessed')}</button>
                    ${sin.repair ? `<button class="btn btn-small" data-action="toggle-repair" data-id="${escapeHtml(sin.id)}">${t(sin.repair.status === 'done' ? 'list.undoRepaired' : 'list.markRepaired')}</button>` : ''}
                    <button class="btn btn-small btn-danger" data-action="delete" data-id="${escapeHtml(sin.id)}">${t('list.delete')}</button>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

function handleListClick(event) {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    if (button.dataset.action === 'toggle-confessed') toggleConfessed(button.dataset.id);
    if (button.dataset.action === 'delete') deleteSin(button.dataset.id);
    if (button.dataset.action === 'toggle-repair') toggleRepair(button.dataset.id);
    if (button.dataset.action === 'reveal') revealEntry(button.dataset.id);
}

function repairText(repair) {
    return [repair.whom, repair.what].filter(Boolean).join(': ');
}

function toggleRepair(sinId) {
    const sin = findSin(sinId);
    if (sin && sin.repair) {
        sin.repair.status = sin.repair.status === 'done' ? 'todo' : 'done';
        saveSins();
        updateDisplay();
    }
}

// The commandment is optional, so an entry may have only a date.
function commandmentAndDate(sin) {
    return [commandmentName(sin.commandment), formatDate(sin.date)].filter(Boolean).join(' • ');
}

// Kind and count, shown next to the commandment in the confession list and the .txt file.
function kindAndCount(sin) {
    return [
        sin.kind ? t(`kind.${sin.kind}`) : '',
        sin.count ? t('confession.times', { count: sin.count }) : '',
    ].filter(Boolean).join(', ');
}

// Resolution and repair: a private note, not part of what is said in confession.
function privateNote(sin) {
    return [
        sin.resolution ? `${t('list.resolutionLabel')} ${sin.resolution}` : '',
        sin.repair ? `${t('list.repairLabel')} ${repairText(sin.repair)}` : '',
    ].filter(Boolean).join('; ');
}

function toggleConfessed(sinId) {
    const sin = findSin(sinId);
    if (sin) {
        sin.confessed = !sin.confessed;
        saveSins();
        updateDisplay();
    }
}

function deleteSin(sinId) {
    if (confirm(t('list.confirmDelete'))) {
        sins = sins.filter(sin => String(sin.id) !== String(sinId));
        saveSins();
        updateDisplay();
    }
}

// Patterns (point h): what recurs, without numbers or ranking.
function updatePatterns() {
    const container = document.getElementById('patterns');
    const result = Patterns.findPatterns(sins);
    if (!result.enough) {
        container.innerHTML = `<p>${t('patterns.notEnough')}</p>`;
        return;
    }
    const commandments = result.commandments.length
        ? result.commandments.map(number => escapeHtml(commandmentName(number))).join('<br>')
        : t('patterns.noCommandment');
    const roots = result.roots.length
        ? result.roots.map(value => `<span class="root-tag">${escapeHtml(cardinalName(value))}</span>`).join(' ')
        : t('patterns.noRoot');
    container.innerHTML = `
        <div class="guide-box"><strong>${t('patterns.commandment')}</strong><br>${commandments}</div>
        <div class="guide-box"><strong>${t('patterns.root')}</strong><br>${roots}</div>
        <p><em>${t('patterns.resolutionHint')}</em></p>
    `;
}

// Confession
// Grave first, then doubtful, then venial; newest first inside each group.
function sortGraveFirst(list) {
    return list.sort((a, b) =>
        severityView(a.severity).order - severityView(b.severity).order
        || new Date(b.date) - new Date(a.date));
}

// Ids of the entries on the generated list; "Mark as confessed" applies to exactly these.
let generatedConfessionIds = null;

// KKK 1456: all mortal sins must be confessed, so grave and doubtful entries ignore the period.
function confessionCandidates(period) {
    const unconfessed = sins.filter(sin => !sin.confessed);
    const inPeriod = new Set(filterByPeriod(unconfessed, period));
    return sortGraveFirst(unconfessed.filter(sin =>
        inPeriod.has(sin) || sin.severity === 'ciężki' || sin.severity === 'wątpliwy'));
}

function generateConfession() {
    const period = document.getElementById('confession-period').value;
    const container = document.getElementById('confession-list');
    const filteredSins = confessionCandidates(period);
    generatedConfessionIds = filteredSins.map(sin => String(sin.id));

    if (filteredSins.length === 0) {
        container.innerHTML = `<div class="confession-list"><p>${t('confession.empty')}</p></div>`;
        return;
    }

    let html = '<div class="confession-list">';
    html += `<h4>${t('confession.listTitle')}</h4>`;
    html += `<p><em>${t('confession.graveFirst')}</em></p>`;

    filteredSins.forEach((sin, index) => {
        const severityIcon = severityView(sin.severity).icon;
        html += `
            <div class="confession-item">
                <strong>${index + 1}. ${severityIcon} ${descriptionHtml(sin)}</strong><br>
                <small>
                    ${escapeHtml(commandmentAndDate(sin))}
                    ${kindAndCount(sin) ? ` • ${escapeHtml(kindAndCount(sin))}` : ''}
                    ${sin.cardinal ? ` <span class="root-tag">${escapeHtml(cardinalName(sin.cardinal))}</span>` : ''}
                    ${sin.context && !isContentHidden(sin) ? `<br>${t('confession.contextLabel')} ${escapeHtml(sin.context)}` : ''}
                    ${privateNote(sin) && !isContentHidden(sin) ? `<br><em>${t('confession.privateNote')} ${escapeHtml(privateNote(sin))}</em>` : ''}
                </small>
            </div>
        `;
    });

    html += '</div>';
    container.innerHTML = html;
}

function markAsConfessed() {
    if (generatedConfessionIds === null) {
        alert(t('confession.generateFirst'));
        return;
    }
    const filteredSins = sins.filter(sin => !sin.confessed && generatedConfessionIds.includes(String(sin.id)));

    if (filteredSins.length === 0) {
        alert(t('confession.noneToMark'));
        return;
    }

    if (confirm(t('confession.confirmMark', { count: filteredSins.length }))) {
        const confessedAt = new Date().toISOString();
        filteredSins.forEach(sin => {
            sin.confessed = true;
            sin.confessedAt = confessedAt;
        });
        if (settings.eraseAfterConfession && confirm(t('privacy.confirmErase', { count: filteredSins.length }))) {
            const confessedIds = new Set(filteredSins.map(sin => String(sin.id)));
            sins = sins.map(sin => (confessedIds.has(String(sin.id)) ? DataStore.redactEntry(sin) : sin));
        }
        saveSins();
        confessions.push({ date: localDateString(), penanceDone: null });
        saveConfessions();
        clearConfessionList();
        updateDisplay();
        document.getElementById('penance-dialog').showModal();
    }
}

// KKK 1459–1460: the penance answer for the newest confession.
function answerPenance(done) {
    const latest = confessions[confessions.length - 1];
    if (latest) {
        latest.penanceDone = done;
        saveConfessions();
    }
    const dialog = document.getElementById('penance-dialog');
    if (dialog.open) dialog.close();
    updatePenanceReminders();
}

// One question per day; "Another question" moves to the next one.
let scriptureIndex = Math.floor(Date.now() / 86400000) % GuideData.SCRIPTURE_QUESTIONS.length;

function showScriptureQuestion() {
    const question = GuideData.SCRIPTURE_QUESTIONS[scriptureIndex];
    const english = I18N.getLanguage() === 'en';
    const reference = english ? question.refEn : question.refPl;
    document.getElementById('scripture-question').textContent =
        `${t('scripture.read', { reference })} ${english ? question.en : question.pl}`;
}

function nextScriptureQuestion() {
    scriptureIndex = (scriptureIndex + 1) % GuideData.SCRIPTURE_QUESTIONS.length;
    showScriptureQuestion();
}

function lastConfessionDate() {
    return confessions.map(confession => confession.date).sort().pop() || null;
}

function daysSince(dateString) {
    const then = new Date(`${dateString}T00:00:00`);
    return Math.floor((new Date() - then) / 86400000);
}

function statusBox(text, variant = '') {
    return `<div class="status-box ${variant}">${text}</div>`;
}

// Last confession, the annual precept (KKK 1457, 2042) and the Communion warning (KKK 1385, 1415, 1457).
function updateConfessionStatus() {
    const boxes = [];
    const lastDate = lastConfessionDate();
    boxes.push(statusBox(lastDate
        ? t('confession.lastDate', { date: escapeHtml(formatDate(lastDate)) })
        : t('confession.noDate')));
    if (!lastDate || daysSince(lastDate) > 365) boxes.push(statusBox(t('confession.annual')));

    const unconfessed = sins.filter(sin => !sin.confessed);
    if (unconfessed.some(sin => sin.severity === 'ciężki')) {
        boxes.push(statusBox(t('confession.graveWarning'), 'status-warning'));
    }
    if (unconfessed.some(sin => sin.severity === 'wątpliwy')) {
        boxes.push(statusBox(t('confession.doubtfulNote'), 'status-doubtful'));
    }
    document.getElementById('confession-status').innerHTML = boxes.join('');
}

function saveManualConfessionDate() {
    const input = document.getElementById('manual-confession-date');
    if (!input.value || input.value > localDateString()) {
        alert(t('confession.invalidDate'));
        return;
    }
    confessions.push({ date: input.value, penanceDone: null });
    saveConfessions();
    input.value = '';
    updateConfessionStatus();
    alert(t('confession.dateSaved'));
}

function updatePenanceReminders() {
    const container = document.getElementById('penance-reminders');
    container.innerHTML = confessions
        .map((confession, index) => ({ confession, index }))
        .filter(({ confession }) => confession.penanceDone === false)
        .map(({ confession, index }) => `
            <div class="penance-reminder">
                ${t('penance.reminder', { date: escapeHtml(formatDate(confession.date)) })}
                <button type="button" class="btn btn-small" data-penance-index="${index}">${t('penance.markDone')}</button>
            </div>`)
        .join('');
}

function handlePenanceReminderClick(event) {
    const button = event.target.closest('button[data-penance-index]');
    if (!button) return;
    const confession = confessions[Number(button.dataset.penanceIndex)];
    if (confession) {
        confession.penanceDone = true;
        saveConfessions();
        updatePenanceReminders();
    }
}

// Backup
function updateDataInfo() {
    const unconfessed = sins.filter(sin => !sin.confessed).length;
    document.getElementById('data-info').innerHTML = `
        <strong>${t('backup.totalLabel')}</strong> ${sins.length}<br>
        <strong>${t('backup.unconfessedLabel')}</strong> ${unconfessed}
    `;
}

function downloadFile(content, type, fileName) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function todayStamp() {
    return new Date().toISOString().split('T')[0];
}

function exportData() {
    try {
        const data = DataStore.buildBackup(sins, confessions);
        downloadFile(JSON.stringify(data, null, 2), 'application/json', `backup-${todayStamp()}.json`);
        showSuccess(t('backup.exported'));
    } catch (error) {
        showError(t('backup.exportFailed', { message: error.message }));
    }
}

function importData(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (loadEvent) {
        let backup;
        try {
            backup = DataStore.parseBackup(loadEvent.target.result);
        } catch (error) {
            const reasons = { 'invalid-json': 'backup.invalidJson', 'invalid-format': 'backup.invalidFormat', 'newer-version': 'backup.newerVersion' };
            showError(t('backup.importFailed', { message: t(reasons[error.code] || 'backup.invalidFormat') }));
            return;
        }
        if (confirm(t('backup.confirmImport', { count: backup.entries.length }))) {
            sins = backup.entries;
            saveSins();
            if (backup.confessions.length > 0) {
                confessions = backup.confessions;
                saveConfessions();
            }
            updateDisplay();
            const skippedNote = backup.skipped > 0 ? ` ${t('backup.skipped', { count: backup.skipped })}` : '';
            showSuccess(t('backup.imported', { count: backup.entries.length }) + skippedNote);
        }
    };
    reader.readAsText(file);
    // Allow choosing the same file again later.
    event.target.value = '';
}

function exportForConfession() {
    const unconfessedSins = sins.filter(sin => !sin.confessed);
    if (unconfessedSins.length === 0) {
        alert(t('backup.noneToConfess'));
        return;
    }

    let text = `${t('export.title')}\n==================\n\n`;
    text += `${t('export.generatedOn')} ${new Date().toLocaleDateString(I18N.locale())}\n`;
    text += `${t('export.total')} ${unconfessedSins.length}\n\n`;

    sortGraveFirst(unconfessedSins).forEach((sin, index) => {
        const severityText = t(severityView(sin.severity).exportKey);
        text += `${index + 1}. [${severityText}] ${sin.description}\n`;
        text += `   ${[commandmentAndDate(sin), kindAndCount(sin)].filter(Boolean).join(' • ')}\n`;
        if (sin.cardinal) text += `   ${t('export.cardinal')} ${cardinalName(sin.cardinal)}\n`;
        if (sin.context) text += `   ${t('export.context')} ${sin.context}\n`;
        if (privateNote(sin)) text += `   ${t('confession.privateNote')} ${privateNote(sin)}\n`;
        text += '\n';
    });

    downloadFile(text, 'text/plain;charset=utf-8', `${t('export.fileName')}-${todayStamp()}.txt`);
    showSuccess(t('backup.confessionDownloaded'));
}

function clearConfirmation() {
    const word = t('backup.clearWord');
    if (prompt(t('backup.clearPrompt', { word })) === word) {
        sins = [];
        confessions = [];
        saveSins();
        saveConfessions();
        updateDisplay();
        showSuccess(t('backup.cleared'));
    }
}

let successTimer = null;

function showSuccess(message) {
    const box = document.getElementById('app-message');
    box.textContent = message;
    box.hidden = false;
    clearTimeout(successTimer);
    // About 60 ms per character, so a long message stays long enough to read.
    successTimer = setTimeout(() => { box.hidden = true; }, Math.max(6000, message.length * 60));
}

// An error stays until the user closes it, so a failed save is never missed.
function showError(message) {
    document.getElementById('app-error-text').textContent = message;
    document.getElementById('app-error').hidden = false;
}

function closeError() {
    document.getElementById('app-error').hidden = true;
}

function updateDisplay() {
    updatePatterns();
    updateSinsList();
    updateDataInfo();
    updatePenanceReminders();
    updateConfessionStatus();
    // "Mark as confessed" acts on the list as shown, so the shown list must match the entries.
    if (generatedConfessionIds !== null) generateConfession();
}

function clearConfessionList() {
    generatedConfessionIds = null;
    document.getElementById('confession-list').innerHTML = '';
}

function setLanguage(language) {
    I18N.setLanguage(language);
    document.querySelectorAll('.language-btn').forEach(button => {
        button.classList.toggle('active', button.dataset.language === language);
    });
    localStorage.setItem('preferredLanguage', language);
    fillFormOptions();
    fillCheckItems();
    renderGuide();
    renderRoots();
    showScriptureQuestion();
    // The shown result is in the old language, so it goes; a suggestion already in the form stays.
    document.getElementById('verification-result').innerHTML = '';
    lastSuggestion = null;
    updateDisplay();
}

function bindEvents() {
    document.querySelectorAll('.language-btn').forEach(button => {
        button.addEventListener('click', () => setLanguage(button.dataset.language));
    });
    document.querySelectorAll('.tab').forEach(tab => {
        tab.addEventListener('click', () => showTab(tab.dataset.tab));
    });
    // Delegated: guide sections are re-rendered on every language change.
    document.addEventListener('click', event => {
        const button = event.target.closest('[data-toggle]');
        if (button) toggleGuideSection(button.dataset.toggle);
    });
    document.getElementById('check-item').addEventListener('change', handleGuideItemChange);
    document.getElementById('sin-form').addEventListener('submit', handleSinFormSubmit);
    document.getElementById('sin-form').addEventListener('change', event => {
        if (event.target.name === 'severity') updateCountVisibility();
    });
    document.getElementById('open-entry-form').addEventListener('click', openEntryForm);
    document.getElementById('cancel-entry').addEventListener('click', closeEntryForm);
    document.getElementById('finish-without-entry').addEventListener('click', finishWithoutEntry);
    document.getElementById('check-button').addEventListener('click', verifyAction);
    document.getElementById('filter-period').addEventListener('change', updateSinsList);
    document.getElementById('filter-confessed').addEventListener('change', updateSinsList);
    document.getElementById('sins-list').addEventListener('click', handleListClick);
    document.getElementById('confession-list').addEventListener('click', handleListClick);
    const hideContentBox = document.getElementById('setting-hide-content');
    hideContentBox.checked = settings.hideContent;
    hideContentBox.addEventListener('change', () => setHideContent(hideContentBox.checked));
    const eraseBox = document.getElementById('setting-erase-after-confession');
    eraseBox.checked = settings.eraseAfterConfession;
    eraseBox.addEventListener('change', () => {
        updateSettings({ eraseAfterConfession: eraseBox.checked });
    });
    document.getElementById('unlock-form').addEventListener('submit', unlockVault);
    window.addEventListener('storage', reloadWhenChangedElsewhere);
    document.getElementById('forgot-password').addEventListener('click', forgotPassword);
    document.getElementById('enable-encryption-form').addEventListener('submit', enableEncryption);
    document.getElementById('disable-encryption').addEventListener('click', disableEncryption);
    document.getElementById('generate-confession').addEventListener('click', generateConfession);
    document.getElementById('mark-confessed').addEventListener('click', markAsConfessed);
    document.querySelectorAll('[data-penance]').forEach(button => {
        button.addEventListener('click', () => answerPenance(button.dataset.penance === 'done'));
    });
    // Closing with Escape counts as "not yet", so the reminder stays.
    document.getElementById('penance-dialog').addEventListener('cancel', () => answerPenance(false));
    document.getElementById('penance-reminders').addEventListener('click', handlePenanceReminderClick);
    document.getElementById('save-confession-date').addEventListener('click', saveManualConfessionDate);
    document.getElementById('next-scripture').addEventListener('click', nextScriptureQuestion);
    document.getElementById('confession-period').addEventListener('change', clearConfessionList);
    document.getElementById('export-data').addEventListener('click', exportData);
    document.getElementById('import-file').addEventListener('change', importData);
    document.getElementById('export-confession').addEventListener('click', exportForConfession);
    document.getElementById('clear-data').addEventListener('click', clearConfirmation);
    document.getElementById('app-error-close').addEventListener('click', closeError);
}

document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    setLanguage(localStorage.getItem('preferredLanguage') || 'pl');
    showStorageError();
    updateEncryptionSettings();
    if (settings.encrypted) showUnlockScreen();
    registerServiceWorker();
});

// Offline support (sw.js). Browsers allow it only on https or localhost; elsewhere the app still works online.
function registerServiceWorker() {
    if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
    navigator.serviceWorker.register('sw.js').catch(() => {});
}
