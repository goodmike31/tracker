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
    updateDisplay();
}

function setHideContent(hide) {
    updateSettings({ hideContent: hide });
    revealedIds.clear();
    updateDisplay();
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
        showNotice(t('vault.enabled'));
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
    showNotice(t('vault.disabled'));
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

    if (tabName === 'wiecej') updateDataInfo();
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
    const write = item.offerWriteDown === false ? ''
        : ` <button type="button" class="link-button" data-guide-item="${escapeHtml(item.id)}">${t('guide.writeDown')}</button>`;
    return `<li>${escapeHtml(itemText(item))}${reference}${tip}${note}${write}</li>`;
}

// Opens the entry form about a guide item. The description and the assessment stay the user's own words.
function writeDownGuideItem(itemId) {
    showTab('rachunek');
    if (document.getElementById('sin-form').hidden) openEntryForm();
    const select = document.getElementById('check-item');
    // Like the select's own "change" event: the same item again keeps the suggestion already used.
    if (select.value !== itemId) {
        select.value = itemId;
        handleGuideItemChange();
    }
    document.getElementById('sin-description').focus();
}

function handleGuideClick(event) {
    const button = event.target.closest('button[data-guide-item]');
    if (button) writeDownGuideItem(button.dataset.guideItem);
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
// A hidden field is also disabled: the browser cannot show its error, so an invalid hidden value would
// block "Zapisz" without a word. A disabled field keeps its value in case the user switches back.
function updateCountVisibility() {
    const hidden = !SEVERITIES_WITH_COUNT.includes(chosenSeverity());
    document.getElementById('count-group').hidden = hidden;
    document.getElementById('sin-count').disabled = hidden;
}

function openEntryForm() {
    document.getElementById('exam-start').hidden = true;
    document.getElementById('sin-form').hidden = false;
    document.getElementById('sin-date').value = localDateString();
    document.getElementById('sin-description').focus();
}

// Ids of entries saved since the examination started. The finish button must not say "without an entry"
// while one of them still exists; deleting, clearing or importing can remove them again.
let idsSavedDuringExamination = [];

function entriesSavedDuringExamination() {
    return idsSavedDuringExamination.some(id => findSin(id));
}

function updateFinishButton() {
    const button = document.getElementById('finish-examination');
    button.dataset.i18n = entriesSavedDuringExamination() ? 'exam.finishAfterSave' : 'exam.finish';
    button.textContent = t(button.dataset.i18n);
}

// Closing the form forgets everything in it, also the suggestion it would have saved.
function closeEntryForm() {
    const form = document.getElementById('sin-form');
    form.reset();
    form.hidden = true;
    form.querySelectorAll('details').forEach(details => { details.open = false; });
    document.getElementById('exam-start').hidden = false;
    forgetSuggestion();
    autoFilled = { commandment: null, cardinal: null };
    updateCheckQuestions();
    updateCountVisibility();
    updateFinishButton();
    // The button that had focus is now hidden; without this, keyboard focus falls back to the page start.
    document.getElementById('open-entry-form').focus();
}

function finishExamination() {
    const message = entriesSavedDuringExamination() ? t('exam.finishedAfterSave') : t('exam.finished');
    idsSavedDuringExamination = [];
    closeEntryForm();
    showNotice(message);
}

function handleSinFormSubmit(event) {
    event.preventDefault();

    const severity = chosenSeverity();
    const item = selectedGuideItem();
    const id = Date.now();
    sins.push({
        ...DataStore.V2_DEFAULTS,
        id,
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
    idsSavedDuringExamination.push(id);
    closeEntryForm();
    updateDisplay();
    // KKK 1385, 1415, 1457: said once, quietly, right where a grave sin is recorded.
    showNotice(severity === 'ciężki' ? `${t('add.saved')} ${t('confession.graveWarning')}` : t('add.saved'));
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

// A suggestion was made for the previous item, so it must not stay on screen or go into the entry.
function forgetSuggestion() {
    const chosen = document.querySelector('input[name="severity"]:checked');
    if (pendingCheck && chosen && chosen.value === pendingCheck.severity) {
        chosen.checked = false;
        updateCountVisibility();
    }
    document.getElementById('verification-result').innerHTML = '';
    lastSuggestion = null;
    pendingCheck = null;
}

function handleGuideItemChange() {
    forgetSuggestion();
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
    // Focus on the chosen assessment, so a screen reader says which one was set.
    document.querySelector('input[name="severity"]:checked').focus();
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
    'ciężki': { itemClass: 'serious', badgeClass: 'severity-serious', badge: 'severity.graveBadge', exportKey: 'export.grave', order: 0 },
    'wątpliwy': { itemClass: 'doubtful', badgeClass: 'severity-doubtful', badge: 'severity.doubtfulBadge', exportKey: 'export.doubtful', order: 1 },
    powszedni: { itemClass: 'venial', badgeClass: 'severity-venial', badge: 'severity.venialBadge', exportKey: 'export.venial', order: 2 },
};

function severityView(severity) {
    return SEVERITY_VIEW[severity] || SEVERITY_VIEW.powszedni;
}

// Entry cards, used by the confession list and by the archive of confessed entries.
// Options (mark, amends, delete) are folded, so the list reads as a list.
function entryCardHtml(sin, number = null) {
    const view = severityView(sin.severity);
    const facts = [commandmentAndDate(sin), kindAndCount(sin)].filter(Boolean).join(' • ');
    const hidden = isContentHidden(sin);
    return `
        <article class="sin-item ${view.itemClass} ${sin.confessed ? 'confessed' : ''}" data-entry-id="${escapeHtml(sin.id)}">
            <div class="sin-header">
                <span class="sin-severity ${view.badgeClass}">${t(view.badge)}</span>
                ${sin.cardinal ? `<span class="root-tag">${escapeHtml(cardinalName(sin.cardinal))}</span>` : ''}
            </div>
            <div class="sin-description">${number ? `${number}. ` : ''}${descriptionHtml(sin)}</div>
            <div class="sin-details">
                ${escapeHtml(facts)}
                ${sin.context && !hidden ? `<br>${t('list.contextLabel')} ${escapeHtml(sin.context)}` : ''}
                ${privateNoteHtml(sin, hidden)}
            </div>
            <details class="entry-options">
                <summary>${t('list.options')}</summary>
                <div class="sin-actions">
                    <button type="button" class="btn btn-small btn-quiet" data-action="toggle-confessed" data-id="${escapeHtml(sin.id)}">${sin.confessed ? t('list.undoConfessed') : t('list.markConfessed')}</button>
                    ${sin.repair ? `<button type="button" class="btn btn-small btn-quiet" data-action="toggle-repair" data-id="${escapeHtml(sin.id)}">${t(sin.repair.status === 'done' ? 'list.undoRepaired' : 'list.markRepaired')}</button>` : ''}
                    <button type="button" class="btn btn-small btn-danger" data-action="delete" data-id="${escapeHtml(sin.id)}">${t('list.delete')}</button>
                </div>
            </details>
        </article>`;
}

// Resolution and amends: a note for the penitent, not part of what is said in confession.
// The screen and the .txt file use the same parts, so they say the same thing.
function privateNoteParts(sin, hidden = false) {
    const parts = [];
    if (sin.resolution && !hidden) parts.push(`${t('list.resolutionLabel')} ${sin.resolution}`);
    if (sin.repair) {
        const status = t(sin.repair.status === 'done' ? 'list.repairDone' : 'list.repairTodo');
        const text = hidden ? '' : `${repairText(sin.repair)} `;
        parts.push(`${t('list.repairLabel')} ${text}(${status})`);
    }
    return parts;
}

function privateNoteHtml(sin, hidden) {
    const parts = privateNoteParts(sin, hidden);
    return parts.length ? `<br><em>${t('confession.privateNote')} ${escapeHtml(parts.join('; '))}</em>` : '';
}

function handleEntryClick(event) {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const { action, id } = button.dataset;
    if (action === 'toggle-confessed') toggleConfessed(id);
    if (action === 'delete') deleteSin(id);
    if (action === 'toggle-repair') toggleRepair(id);
    if (action === 'reveal') revealEntry(id);
    restoreFocusAfterEntryAction(event.currentTarget, action, id);
}

// The action draws the lists again, so the pressed button is gone and keyboard focus would fall to
// the page start. Focus goes, in this order, to:
// 1. the same button, if the entry is still in this list;
// 2. the entry's "Opcje", if the entry is still there but the button is not (for example after "Pokaż");
// 3. the same action on another entry, if it is visible (the next repair in the box of repairs);
// 4. the summary of the archive, or the heading of the confession list.
function restoreFocusAfterEntryAction(list, action, id) {
    const sameButton = list.querySelector(`button[data-action="${action}"][data-id="${CSS.escape(id)}"]`);
    if (sameButton) {
        const options = sameButton.closest('details.entry-options');
        if (options) options.open = true;
        sameButton.focus();
        return;
    }
    const card = list.querySelector(`[data-entry-id="${CSS.escape(id)}"]`);
    if (card) {
        card.querySelector('.entry-options summary').focus();
        return;
    }
    // A button inside folded "Opcje" cannot take focus.
    const sameActionVisible = [...list.querySelectorAll(`button[data-action="${action}"]`)]
        .find(button => !button.closest('details:not([open])'));
    if (sameActionVisible) {
        sameActionVisible.focus();
        return;
    }
    const archive = list.closest('details');
    const heading = archive ? archive.querySelector('summary') : document.getElementById('confession-list-title');
    heading.focus();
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

function privateNote(sin) {
    return privateNoteParts(sin).join('; ');
}

function toggleConfessed(sinId) {
    const sin = findSin(sinId);
    if (sin) {
        sin.confessed = !sin.confessed;
        // The archive is ordered by this date, as after "Mark as confessed" for the whole list.
        sin.confessedAt = sin.confessed ? new Date().toISOString() : null;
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

// Ids of the entries on the shown list; "Mark as confessed" applies to exactly these.
let shownConfessionIds = [];

// KKK 1456: all mortal sins must be confessed, so grave and doubtful entries ignore the period.
function confessionCandidates(period) {
    const unconfessed = sins.filter(sin => !sin.confessed);
    const inPeriod = new Set(filterByPeriod(unconfessed, period));
    return sortGraveFirst(unconfessed.filter(sin =>
        inPeriod.has(sin) || sin.severity === 'ciężki' || sin.severity === 'wątpliwy'));
}

function selectedPeriod() {
    return document.getElementById('confession-period').value;
}

function updateConfessionList() {
    const container = document.getElementById('confession-list');
    const candidates = confessionCandidates(selectedPeriod());
    shownConfessionIds = candidates.map(sin => String(sin.id));
    container.innerHTML = candidates.length
        ? candidates.map((sin, index) => entryCardHtml(sin, index + 1)).join('')
        : `<p>${t('confession.empty')}</p>`;
}

// Newest confession first.
function updateConfessedList() {
    const confessed = sins.filter(sin => sin.confessed)
        .sort((a, b) => String(b.confessedAt || '').localeCompare(String(a.confessedAt || '')) || new Date(b.date) - new Date(a.date));
    document.getElementById('confessed-list').innerHTML = confessed.length
        ? confessed.map(sin => entryCardHtml(sin)).join('')
        : `<p>${t('archive.empty')}</p>`;
}

// KKK 1459: amends are still owed after absolution, so confessed entries with amends to make stay in view.
function updateRepairsAfterConfession() {
    const owed = sins.filter(sin => sin.confessed && sin.repair && sin.repair.status === 'todo');
    document.getElementById('repairs-after-confession').innerHTML = owed.length ? `
        <div class="info-box">
            <strong>${t('repairs.heading')}</strong>
            <ul>${owed.map(sin => `
                <li>${isContentHidden(sin) ? t('privacy.hidden') : escapeHtml(repairText(sin.repair))}
                    <button type="button" class="btn btn-small btn-quiet" data-action="toggle-repair" data-id="${escapeHtml(sin.id)}">${t('list.markRepaired')}</button>
                </li>`).join('')}
            </ul>
        </div>` : '';
}

function recordConfession() {
    confessions.push({ date: localDateString(), penanceDone: null });
    saveConfessions();
    updateDisplay();
    document.getElementById('penance-dialog').showModal();
}

function markAsConfessed() {
    const listed = sins.filter(sin => !sin.confessed && shownConfessionIds.includes(String(sin.id)));

    // A confession with nothing written down still counts for the annual precept and the penance.
    if (listed.length === 0) {
        if (confirm(t('confession.confirmDateOnly'))) recordConfession();
        return;
    }
    if (!confirm(t('confession.confirmMark', { count: listed.length }))) return;

    const confessedAt = new Date().toISOString();
    listed.forEach(sin => {
        sin.confessed = true;
        sin.confessedAt = confessedAt;
    });
    if (settings.eraseAfterConfession && confirm(t('privacy.confirmErase', { count: listed.length }))) {
        const confessedIds = new Set(listed.map(sin => String(sin.id)));
        sins = sins.map(sin => (confessedIds.has(String(sin.id)) ? DataStore.redactEntry(sin) : sin));
    }
    saveSins();
    recordConfession();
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
        showError(t('confession.invalidDate'));
        return;
    }
    confessions.push({ date: input.value, penanceDone: null });
    saveConfessions();
    input.value = '';
    updateConfessionStatus();
    showNotice(t('confession.dateSaved'));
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
        showNotice(t('backup.exported'));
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
            showNotice(t('backup.imported', { count: backup.entries.length }) + skippedNote);
        }
    };
    reader.readAsText(file);
    // Allow choosing the same file again later.
    event.target.value = '';
}

function exportForConfession() {
    const listed = confessionCandidates(selectedPeriod());
    if (listed.length === 0) {
        showNotice(t('confession.empty'));
        return;
    }

    let text = `${t('export.title')}\n==================\n\n`;
    text += `${t('export.generatedOn')} ${new Date().toLocaleDateString(I18N.locale())}\n`;
    text += `${t('export.total')} ${listed.length}\n\n`;

    listed.forEach((sin, index) => {
        const severityText = t(severityView(sin.severity).exportKey);
        const description = sin.redacted ? t('privacy.redacted') : sin.description;
        text += `${index + 1}. [${severityText}] ${description}\n`;
        text += `   ${[commandmentAndDate(sin), kindAndCount(sin)].filter(Boolean).join(' • ')}\n`;
        if (sin.cardinal) text += `   ${t('export.cardinal')} ${cardinalName(sin.cardinal)}\n`;
        if (sin.context) text += `   ${t('export.context')} ${sin.context}\n`;
        if (privateNote(sin)) text += `   ${t('confession.privateNote')} ${privateNote(sin)}\n`;
        text += '\n';
    });

    downloadFile(text, 'text/plain;charset=utf-8', `${t('export.fileName')}-${todayStamp()}.txt`);
    showNotice(t('backup.confessionDownloaded'));
}

function clearConfirmation() {
    const word = t('backup.clearWord');
    if (prompt(t('backup.clearPrompt', { word })) === word) {
        sins = [];
        confessions = [];
        saveSins();
        saveConfessions();
        updateDisplay();
        showNotice(t('backup.cleared'));
    }
}

let noticeTimer = null;

// A short notice that hides itself; errors use showError and stay.
function showNotice(message) {
    const box = document.getElementById('app-message');
    box.textContent = message;
    box.hidden = false;
    clearTimeout(noticeTimer);
    // About 60 ms per character, so a long message stays long enough to read.
    noticeTimer = setTimeout(() => { box.hidden = true; }, Math.max(6000, message.length * 60));
}

// An error stays until the user closes it, so a failed save is never missed.
function showError(message) {
    document.getElementById('app-error-text').textContent = message;
    document.getElementById('app-error').hidden = false;
}

function closeError() {
    document.getElementById('app-error').hidden = true;
}

// "Mark as confessed" acts on the list as shown, so every change of the entries redraws the list.
function updateDisplay() {
    updateFinishButton();
    updateConfessionStatus();
    updatePenanceReminders();
    updateConfessionList();
    updateRepairsAfterConfession();
    updatePatterns();
    updateConfessedList();
    updateDataInfo();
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
    document.getElementById('guide-commandments').addEventListener('click', handleGuideClick);
    document.getElementById('sin-form').addEventListener('submit', handleSinFormSubmit);
    document.getElementById('sin-form').addEventListener('change', event => {
        if (event.target.name === 'severity') updateCountVisibility();
    });
    document.getElementById('open-entry-form').addEventListener('click', openEntryForm);
    document.getElementById('cancel-entry').addEventListener('click', closeEntryForm);
    document.getElementById('finish-examination').addEventListener('click', finishExamination);
    document.getElementById('check-button').addEventListener('click', verifyAction);
    ['confession-list', 'confessed-list', 'repairs-after-confession'].forEach(id => {
        document.getElementById(id).addEventListener('click', handleEntryClick);
    });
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
    document.getElementById('mark-confessed').addEventListener('click', markAsConfessed);
    document.querySelectorAll('[data-penance]').forEach(button => {
        button.addEventListener('click', () => answerPenance(button.dataset.penance === 'done'));
    });
    // Closing with Escape counts as "not yet", so the reminder stays.
    document.getElementById('penance-dialog').addEventListener('cancel', () => answerPenance(false));
    document.getElementById('penance-reminders').addEventListener('click', handlePenanceReminderClick);
    document.getElementById('save-confession-date').addEventListener('click', saveManualConfessionDate);
    document.getElementById('next-scripture').addEventListener('click', nextScriptureQuestion);
    document.getElementById('confession-period').addEventListener('change', updateConfessionList);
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
