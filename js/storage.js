// Data schema, migration and validation. Pure functions; the storage object is passed in,
// so the same code runs in the browser (localStorage) and in Node tests (a fake).
const DataStore = (() => {
    const SCHEMA_VERSION = 2;

    const KEYS = {
        entries: 'sins',
        schemaVersion: 'schemaVersion',
        confessions: 'confessions',
        settings: 'settings',
    };

    // Fields that existed in schema v1. They are kept exactly as stored.
    const V1_TEXT_FIELDS = ['description', 'date', 'severity', 'commandment', 'cardinal', 'context', 'createdAt'];

    // Fields added in schema v2. Old entries get these defaults; nothing else changes.
    const V2_DEFAULTS = {
        guideItemId: null,
        checkResult: null,
        count: null,
        kind: null,
        resolution: null,
        repair: null,
        confessedAt: null,
        redacted: false,
    };

    // Kind of sin, KKK 1853: thought, word, deed, omission.
    const KINDS = ['thought', 'word', 'deed', 'omission'];
    const REPAIR_STATUSES = ['todo', 'done'];

    const DEFAULT_SETTINGS = { hideContent: false, eraseAfterConfession: false, encrypted: false };

    function escapeHtml(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function isPlainObject(value) {
        return typeof value === 'object' && value !== null && !Array.isArray(value);
    }

    // Returns a v2 entry, or null when the value cannot be an entry at all.
    // Unknown fields pass through unchanged, so data from newer versions is not lost.
    function normalizeEntry(raw) {
        if (!isPlainObject(raw)) return null;
        const entry = { ...raw };

        V1_TEXT_FIELDS.forEach(field => {
            if (entry[field] === undefined || entry[field] === null) {
                entry[field] = '';
            } else if (typeof entry[field] !== 'string') {
                entry[field] = String(entry[field]);
            }
        });
        entry.confessed = raw.confessed === true || raw.confessed === 'true';

        Object.entries(V2_DEFAULTS).forEach(([field, defaultValue]) => {
            if (!(field in entry)) entry[field] = defaultValue;
        });
        return normalizeV2Fields(entry);
    }

    function textOrNull(value) {
        if (value === null || value === undefined || value === '') return null;
        return typeof value === 'string' ? value : String(value);
    }

    // An imported file may carry any value; the screens expect these types.
    function normalizeV2Fields(entry) {
        const count = Number(entry.count);
        entry.count = Number.isInteger(count) && count > 0 ? count : null;
        entry.kind = KINDS.includes(entry.kind) ? entry.kind : null;
        entry.resolution = textOrNull(entry.resolution);
        entry.guideItemId = textOrNull(entry.guideItemId);
        entry.confessedAt = textOrNull(entry.confessedAt);
        entry.checkResult = isPlainObject(entry.checkResult) ? entry.checkResult : null;
        entry.redacted = entry.redacted === true;
        entry.repair = normalizeRepair(entry.repair);
        return entry;
    }

    // Point j: after confession, erase what the user wrote and keep the facts.
    // Kept: date, commandment, root, kind, count, severity, confessedAt. A repair still to do stays
    // whole, because the duty to make amends remains after absolution (KKK 1459).
    function redactEntry(entry) {
        return {
            ...entry,
            description: '',
            context: '',
            resolution: null,
            // The guide item names the sin, so it goes with the description (owner decision 4A).
            guideItemId: null,
            repair: entry.repair && entry.repair.status === 'todo' ? entry.repair : null,
            redacted: true,
        };
    }

    function normalizeRepair(repair) {
        // Plain text is kept as "what", so nothing typed by the user is lost.
        if (typeof repair === 'string' && repair !== '') return { whom: '', what: repair, status: 'todo' };
        if (!isPlainObject(repair)) return null;
        return {
            ...repair,
            whom: textOrNull(repair.whom) || '',
            what: textOrNull(repair.what) || '',
            status: REPAIR_STATUSES.includes(repair.status) ? repair.status : 'todo',
        };
    }

    // Normalizes a list and gives a fresh id to entries with a missing or repeated id.
    // Old versions used Date.now() as id, so two entries saved in one millisecond could clash.
    function normalizeEntries(list) {
        const usedIds = new Set();
        const entries = [];
        let skipped = 0;
        let nextId = Date.now();

        list.forEach(raw => {
            const entry = normalizeEntry(raw);
            if (!entry) {
                skipped += 1;
                return;
            }
            const hasUsableId = (typeof entry.id === 'number' || typeof entry.id === 'string') && entry.id !== '';
            if (!hasUsableId || usedIds.has(String(entry.id))) {
                while (usedIds.has(String(nextId))) nextId += 1;
                entry.id = nextId;
            }
            usedIds.add(String(entry.id));
            entries.push(entry);
        });
        return { entries, skipped };
    }

    function normalizeConfessions(list) {
        if (!Array.isArray(list)) return [];
        return list
            .filter(isPlainObject)
            .map(item => ({ ...item, date: String(item.date ?? ''), penanceDone: item.penanceDone ?? null }))
            .filter(item => /^\d{4}-\d{2}-\d{2}$/.test(item.date));
    }

    function readJson(store, key) {
        const raw = store.getItem(key);
        if (raw === null) return { value: null, raw };
        try {
            return { value: JSON.parse(raw), raw };
        } catch (error) {
            return { value: undefined, raw };
        }
    }

    // Loads entries. If the stored value is unreadable, it is copied to a backup key
    // before anything else happens, so a later save cannot destroy it.
    function loadEntries(store) {
        const { value, raw } = readJson(store, KEYS.entries);
        if (value === null) return { entries: [], error: null };
        if (!Array.isArray(value)) {
            const backupKey = `${KEYS.entries}.unreadable-${new Date().toISOString()}`;
            store.setItem(backupKey, raw);
            store.removeItem(KEYS.entries);
            return { entries: [], error: 'unreadable', backupKey };
        }
        const { entries } = normalizeEntries(value);
        if (Number(store.getItem(KEYS.schemaVersion)) !== SCHEMA_VERSION) {
            saveEntries(store, entries);
        }
        return { entries, error: null };
    }

    function saveEntries(store, entries) {
        store.setItem(KEYS.entries, JSON.stringify(entries));
        store.setItem(KEYS.schemaVersion, String(SCHEMA_VERSION));
    }

    function loadConfessions(store) {
        return normalizeConfessions(readJson(store, KEYS.confessions).value);
    }

    function saveConfessions(store, confessions) {
        store.setItem(KEYS.confessions, JSON.stringify(confessions));
    }

    function loadSettings(store) {
        const { value } = readJson(store, KEYS.settings);
        return { ...DEFAULT_SETTINGS, ...(isPlainObject(value) ? value : {}) };
    }

    function saveSettings(store, settings) {
        store.setItem(KEYS.settings, JSON.stringify(settings));
    }

    function buildBackup(entries, confessions) {
        return { sins: entries, confessions, exportDate: new Date().toISOString(), version: String(SCHEMA_VERSION) };
    }

    // Parses a backup file. Accepts version 1.0 (and files without a version) and version 2.
    // Throws an Error with a code in error.code: invalid-json, invalid-format, newer-version.
    function parseBackup(text) {
        let data;
        try {
            data = JSON.parse(text);
        } catch (error) {
            throw Object.assign(new Error('invalid-json'), { code: 'invalid-json' });
        }
        if (!isPlainObject(data) || !Array.isArray(data.sins)) {
            throw Object.assign(new Error('invalid-format'), { code: 'invalid-format' });
        }
        const version = parseFloat(data.version ?? '1');
        if (!(version <= SCHEMA_VERSION)) {
            throw Object.assign(new Error('newer-version'), { code: 'newer-version' });
        }
        const { entries, skipped } = normalizeEntries(data.sins);
        return { entries, skipped, confessions: normalizeConfessions(data.confessions) };
    }

    return {
        SCHEMA_VERSION,
        KEYS,
        V2_DEFAULTS,
        KINDS,
        escapeHtml,
        normalizeEntry,
        normalizeEntries,
        normalizeConfessions,
        redactEntry,
        loadEntries,
        saveEntries,
        loadConfessions,
        saveConfessions,
        loadSettings,
        saveSettings,
        buildBackup,
        parseBackup,
    };
})();

if (typeof module !== 'undefined') module.exports = DataStore;
