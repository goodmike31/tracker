// Screen logic of the app. Data lives in localStorage; DataStore owns its format.
const t = I18N.t;
const escapeHtml = DataStore.escapeHtml;

const COMMANDMENT_NUMBERS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
// Stored values of the capital sin field. They stay in Polish for compatibility with old data.
const CARDINAL_VALUES = ['pycha', 'chciwość', 'nieczystość', 'zazdrość', 'obżarstwo', 'gniew', 'lenistwo'];

const loaded = DataStore.loadEntries(localStorage);
let sins = loaded.entries;

function saveSins() {
    DataStore.saveEntries(localStorage, sins);
}

function findSin(sinId) {
    return sins.find(sin => String(sin.id) === String(sinId));
}

function showStorageError() {
    if (!loaded.error) return;
    const box = document.getElementById('storage-error');
    box.textContent = t('storage.unreadable', { key: loaded.backupKey });
    box.style.display = 'block';
}

function commandmentName(number) {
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
    const commandmentSelect = document.getElementById('sin-commandment');
    const cardinalSelect = document.getElementById('sin-cardinal');
    const chosenCommandment = commandmentSelect.value;
    const chosenCardinal = cardinalSelect.value;

    commandmentSelect.querySelectorAll('option:not([value=""])').forEach(option => option.remove());
    COMMANDMENT_NUMBERS.forEach(number => commandmentSelect.add(new Option(commandmentName(number), number)));

    cardinalSelect.querySelectorAll('option:not([value=""])').forEach(option => option.remove());
    CARDINAL_VALUES.forEach(value => cardinalSelect.add(new Option(cardinalName(value), value)));

    commandmentSelect.value = chosenCommandment;
    cardinalSelect.value = chosenCardinal;
}

// Tabs
function showTab(tabName) {
    document.querySelectorAll('.tab-section').forEach(section => section.classList.remove('active'));
    document.querySelectorAll('.tab').forEach(tab => tab.classList.toggle('active', tab.dataset.tab === tabName));
    document.getElementById(tabName).classList.add('active');

    if (tabName === 'statystyki') {
        updateStatistics();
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

// Add form
function handleSinFormSubmit(event) {
    event.preventDefault();

    sins.push({
        id: Date.now(),
        description: document.getElementById('sin-description').value,
        date: document.getElementById('sin-date').value,
        severity: document.getElementById('sin-severity').value,
        commandment: document.getElementById('sin-commandment').value,
        cardinal: document.getElementById('sin-cardinal').value,
        context: document.getElementById('sin-context').value,
        confessed: false,
        createdAt: new Date().toISOString(),
    });
    saveSins();

    document.getElementById('sin-form').reset();
    document.getElementById('sin-date').valueAsDate = new Date();

    updateDisplay();
    alert(t('add.saved'));
}

// Check
function verifyAction() {
    const answer = name => document.querySelector(`input[name="${name}"]:checked`)?.value;
    const consciousness = answer('consciousness');
    const freedom = answer('freedom');
    const knowledge = answer('knowledge');
    const consent = answer('consent');

    const resultContainer = document.getElementById('verification-result');

    if (!consciousness || !freedom || !knowledge || !consent) {
        resultContainer.innerHTML = `<div class="result result-uncertain">${t('check.answerAll')}</div>`;
        return;
    }

    if (consciousness === 'no' || freedom === 'no' || knowledge === 'no' || consent === 'no') {
        resultContainer.innerHTML = `
            <div class="result result-no-sin">
                ${t('result.noSinTitle')}<br>
                ${t('result.noSinDetails')}
            </div>`;
    } else if (consciousness === 'partial' || freedom === 'limited' || knowledge === 'uncertain' || consent === 'partial') {
        resultContainer.innerHTML = `
            <div class="result result-uncertain">
                ${t('result.possibleVenialTitle')}<br>
                ${t('result.possibleVenialDetails')}
            </div>`;
    } else {
        resultContainer.innerHTML = `
            <div class="result result-sin">
                ${t('result.sinTitle')}<br>
                ${t('result.sinDetails')}
            </div>`;
    }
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
        const isGrave = sin.severity === 'ciężki';
        html += `
            <div class="sin-item ${isGrave ? 'serious' : 'venial'} ${sin.confessed ? 'confessed' : ''}">
                <div class="sin-header">
                    <span class="sin-severity ${isGrave ? 'severity-serious' : 'severity-venial'}">
                        ${isGrave ? t('severity.graveBadge') : t('severity.venialBadge')}
                    </span>
                    <span>${escapeHtml(formatDate(sin.date))}</span>
                </div>
                <div class="sin-description">${escapeHtml(sin.description)}</div>
                <div class="sin-details">
                    <strong>${t('list.commandmentLabel')}</strong> ${escapeHtml(commandmentName(sin.commandment))}<br>
                    ${sin.cardinal ? `<strong>${t('list.cardinalLabel')}</strong> ${escapeHtml(cardinalName(sin.cardinal))}<br>` : ''}
                    ${sin.context ? `<strong>${t('list.contextLabel')}</strong> ${escapeHtml(sin.context)}<br>` : ''}
                    <strong>${t('list.statusLabel')}</strong> ${sin.confessed ? t('list.confessedOne') : t('list.unconfessedOne')}
                </div>
                <div class="sin-actions">
                    <button class="btn btn-small" data-action="toggle-confessed" data-id="${escapeHtml(sin.id)}">${sin.confessed ? t('list.undoConfessed') : t('list.markConfessed')}</button>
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

// Statistics
function updateStatistics() {
    const container = document.getElementById('stats-grid');
    const commandmentCounts = {};
    sins.forEach(sin => {
        commandmentCounts[sin.commandment] = (commandmentCounts[sin.commandment] || 0) + 1;
    });
    const mostBrokenCommandment = Object.keys(commandmentCounts).reduce(
        (a, b) => (commandmentCounts[a] > commandmentCounts[b] ? a : b), '1');

    const cards = [
        [sins.length, t('stats.total')],
        [sins.filter(sin => sin.severity === 'ciężki').length, t('stats.grave')],
        [sins.filter(sin => sin.severity === 'powszedni').length, t('stats.venial')],
        [sins.filter(sin => !sin.confessed).length, t('stats.unconfessed')],
        [sins.filter(sin => sin.confessed).length, t('stats.confessed')],
        [`${mostBrokenCommandment}.`, t('stats.mostBroken')],
    ];
    container.innerHTML = cards.map(([value, label]) => `
        <div class="stat-card">
            <div class="stat-number">${value}</div>
            <div class="stat-label">${label}</div>
        </div>
    `).join('');
}

// Confession
function sortGraveFirst(list) {
    return list.sort((a, b) => {
        if (a.severity === 'ciężki' && b.severity === 'powszedni') return -1;
        if (a.severity === 'powszedni' && b.severity === 'ciężki') return 1;
        return new Date(b.date) - new Date(a.date);
    });
}

function generateConfession() {
    const period = document.getElementById('confession-period').value;
    const container = document.getElementById('confession-list');
    const filteredSins = sortGraveFirst(filterByPeriod(sins.filter(sin => !sin.confessed), period));

    if (filteredSins.length === 0) {
        container.innerHTML = `<div class="confession-list"><p>${t('confession.empty')}</p></div>`;
        return;
    }

    let html = '<div class="confession-list">';
    html += `<h4>${t('confession.listTitle')}</h4>`;
    html += `<p><em>${t('confession.graveFirst')}</em></p>`;

    filteredSins.forEach((sin, index) => {
        const severityIcon = sin.severity === 'ciężki' ? '🔴' : '🟡';
        html += `
            <div class="confession-item">
                <strong>${index + 1}. ${severityIcon} ${escapeHtml(sin.description)}</strong><br>
                <small>
                    ${escapeHtml(commandmentName(sin.commandment))} • ${escapeHtml(formatDate(sin.date))}
                    ${sin.cardinal ? ` • ${escapeHtml(cardinalName(sin.cardinal))}` : ''}
                    ${sin.context ? `<br>${t('confession.contextLabel')} ${escapeHtml(sin.context)}` : ''}
                </small>
            </div>
        `;
    });

    html += '</div>';
    container.innerHTML = html;
}

function markAsConfessed() {
    const period = document.getElementById('confession-period').value;
    const filteredSins = filterByPeriod(sins.filter(sin => !sin.confessed), period);

    if (filteredSins.length === 0) {
        alert(t('confession.noneToMark'));
        return;
    }

    if (confirm(t('confession.confirmMark', { count: filteredSins.length }))) {
        filteredSins.forEach(sin => {
            sin.confessed = true;
        });
        saveSins();
        updateDisplay();
        generateConfession();
        alert(t('confession.marked'));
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
        const data = DataStore.buildBackup(sins, DataStore.loadConfessions(localStorage));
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
            if (backup.confessions.length > 0) DataStore.saveConfessions(localStorage, backup.confessions);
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
        const severityText = sin.severity === 'ciężki' ? t('export.grave') : t('export.venial');
        text += `${index + 1}. [${severityText}] ${sin.description}\n`;
        text += `   ${commandmentName(sin.commandment)} - ${formatDate(sin.date)}\n`;
        if (sin.cardinal) text += `   ${t('export.cardinal')} ${cardinalName(sin.cardinal)}\n`;
        if (sin.context) text += `   ${t('export.context')} ${sin.context}\n`;
        text += '\n';
    });

    downloadFile(text, 'text/plain;charset=utf-8', `${t('export.fileName')}-${todayStamp()}.txt`);
    showSuccess(t('backup.confessionDownloaded'));
}

function clearConfirmation() {
    const word = t('backup.clearWord');
    if (prompt(t('backup.clearPrompt', { word })) === word) {
        sins = [];
        localStorage.removeItem('sins');
        updateDisplay();
        showSuccess(t('backup.cleared'));
    }
}

function showMessage(boxId, messageId, message) {
    document.getElementById(messageId).textContent = message;
    const box = document.getElementById(boxId);
    box.style.display = 'block';
    setTimeout(() => {
        box.style.display = 'none';
    }, 3000);
}

function showSuccess(message) {
    showMessage('backup-success', 'success-message', message);
}

function showError(message) {
    showMessage('backup-error', 'error-message', message);
}

function updateDisplay() {
    updateStatistics();
    updateSinsList();
    updateDataInfo();
}

function setLanguage(language) {
    I18N.setLanguage(language);
    document.querySelectorAll('.language-btn').forEach(button => {
        button.classList.toggle('active', button.dataset.language === language);
    });
    localStorage.setItem('preferredLanguage', language);
    fillFormOptions();
    document.getElementById('verification-result').innerHTML = '';
    updateDisplay();
}

function bindEvents() {
    document.querySelectorAll('.language-btn').forEach(button => {
        button.addEventListener('click', () => setLanguage(button.dataset.language));
    });
    document.querySelectorAll('.tab').forEach(tab => {
        tab.addEventListener('click', () => showTab(tab.dataset.tab));
    });
    document.querySelectorAll('[data-toggle]').forEach(button => {
        button.addEventListener('click', () => toggleGuideSection(button.dataset.toggle));
    });
    document.getElementById('sin-form').addEventListener('submit', handleSinFormSubmit);
    document.getElementById('check-button').addEventListener('click', verifyAction);
    document.getElementById('filter-period').addEventListener('change', updateSinsList);
    document.getElementById('filter-confessed').addEventListener('change', updateSinsList);
    document.getElementById('sins-list').addEventListener('click', handleListClick);
    document.getElementById('generate-confession').addEventListener('click', generateConfession);
    document.getElementById('mark-confessed').addEventListener('click', markAsConfessed);
    document.getElementById('export-data').addEventListener('click', exportData);
    document.getElementById('import-file').addEventListener('change', importData);
    document.getElementById('export-confession').addEventListener('click', exportForConfession);
    document.getElementById('clear-data').addEventListener('click', clearConfirmation);
}

document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    document.getElementById('sin-date').valueAsDate = new Date();
    setLanguage(localStorage.getItem('preferredLanguage') || 'pl');
    showStorageError();
});
