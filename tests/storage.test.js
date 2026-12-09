// Run all tests: node --test tests/*.test.js
// Optional check with your own backup (prints only counts, never content):
//   REAL_BACKUP=/path/to/backup.json node --test tests/storage.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const DataStore = require('../js/storage.js');

const FIXTURE = path.join(__dirname, 'fixtures', 'backup-v1.0.json');
const V1_FIELDS = ['id', 'description', 'date', 'severity', 'commandment', 'cardinal', 'context', 'confessed', 'createdAt'];

function fakeStore(initial = {}) {
    const data = new Map(Object.entries(initial));
    return {
        getItem: key => (data.has(key) ? data.get(key) : null),
        setItem: (key, value) => data.set(key, String(value)),
        removeItem: key => data.delete(key),
        keys: () => [...data.keys()],
    };
}

function assertMigratedWithoutLoss(original, migrated) {
    assert.equal(migrated.length, original.length);
    original.forEach((oldEntry, index) => {
        Object.keys(oldEntry).forEach(field => {
            assert.deepEqual(migrated[index][field], oldEntry[field], `entry ${index}, field ${field}`);
        });
    });
}

test('v1.0 backup from the old app imports without losing any field', () => {
    const text = fs.readFileSync(FIXTURE, 'utf8');
    const original = JSON.parse(text).sins;
    const { entries, skipped } = DataStore.parseBackup(text);

    assert.equal(skipped, 0);
    assertMigratedWithoutLoss(original, entries);
    entries.forEach(entry => {
        V1_FIELDS.forEach(field => assert.ok(field in entry, field));
        Object.entries(DataStore.V2_DEFAULTS).forEach(([field, value]) => assert.deepEqual(entry[field], value));
    });
});

test('v1 data in localStorage migrates to v2 and records the schema version', () => {
    const original = JSON.parse(fs.readFileSync(FIXTURE, 'utf8')).sins;
    const store = fakeStore({ sins: JSON.stringify(original) });

    const { entries, error } = DataStore.loadEntries(store);

    assert.equal(error, null);
    assertMigratedWithoutLoss(original, entries);
    assert.equal(store.getItem('schemaVersion'), String(DataStore.SCHEMA_VERSION));
    assertMigratedWithoutLoss(original, JSON.parse(store.getItem('sins')));
});

test('a v2 backup round-trips through buildBackup and parseBackup', () => {
    const { entries } = DataStore.parseBackup(fs.readFileSync(FIXTURE, 'utf8'));
    const confessions = [{ date: '2026-11-30', penanceDone: true }];
    const text = JSON.stringify(DataStore.buildBackup(entries, confessions));

    const parsed = DataStore.parseBackup(text);

    assert.deepEqual(parsed.entries, entries);
    assert.deepEqual(parsed.confessions, confessions);
});

test('parseBackup rejects files that are not backups', () => {
    const codeOf = text => {
        try {
            DataStore.parseBackup(text);
            return 'accepted';
        } catch (error) {
            return error.code;
        }
    };
    assert.equal(codeOf('not json'), 'invalid-json');
    assert.equal(codeOf('[]'), 'invalid-format');
    assert.equal(codeOf('{"sins": "x"}'), 'invalid-format');
    assert.equal(codeOf('null'), 'invalid-format');
    assert.equal(codeOf('{"sins": [], "version": "3"}'), 'newer-version');
    assert.equal(codeOf('{"sins": []}'), 'accepted');
});

test('parseBackup skips only values that are not objects and reports how many', () => {
    const text = JSON.stringify({ sins: [{ description: 'a' }, 42, null, 'x', [1], { description: 'b' }] });
    const { entries, skipped } = DataStore.parseBackup(text);
    assert.equal(skipped, 4);
    assert.deepEqual(entries.map(entry => entry.description), ['a', 'b']);
});

test('wrong field types become text instead of being dropped', () => {
    const [entry] = DataStore.parseBackup(JSON.stringify({ sins: [{ description: 7, commandment: 5, confessed: 'true' }] })).entries;
    assert.equal(entry.description, '7');
    assert.equal(entry.commandment, '5');
    assert.equal(entry.confessed, true);
    assert.equal(entry.context, '');
});

test('repeated or missing ids get unique ids; other ids stay', () => {
    const { entries } = DataStore.normalizeEntries([{ id: 5 }, { id: 5 }, {}, { id: 'abc' }]);
    assert.equal(entries[0].id, 5);
    assert.equal(entries[3].id, 'abc');
    assert.equal(new Set(entries.map(entry => String(entry.id))).size, 4);
});

test('unknown fields from newer versions pass through', () => {
    const [entry] = DataStore.normalizeEntries([{ id: 1, futureField: { a: 1 } }]).entries;
    assert.deepEqual(entry.futureField, { a: 1 });
});

test('an HTML payload stays text in the data and is escaped for display', () => {
    const payload = '<img src=x onerror="alert(1)">';
    const [entry] = DataStore.parseBackup(JSON.stringify({ sins: [{ description: payload, id: '1);alert(1);(1' }] })).entries;
    assert.equal(entry.description, payload);
    assert.equal(DataStore.escapeHtml(entry.description), '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
    assert.equal(DataStore.escapeHtml(entry.id), '1);alert(1);(1');
    assert.equal(DataStore.escapeHtml("a'b&c"), 'a&#39;b&amp;c');
    assert.equal(DataStore.escapeHtml(null), '');
});

test('unreadable stored data is kept under a backup key and the app starts empty', () => {
    const store = fakeStore({ sins: 'this is not JSON' });

    const { entries, error, backupKey } = DataStore.loadEntries(store);

    assert.deepEqual(entries, []);
    assert.equal(error, 'unreadable');
    assert.equal(store.getItem(backupKey), 'this is not JSON');
    assert.equal(store.getItem('sins'), null);
});

test('settings and confessions have safe defaults', () => {
    const store = fakeStore({ settings: '{"hideContent": true}', confessions: '[{"date": "2026-01-02"}, {"date": "bad"}, 3]' });
    assert.deepEqual(DataStore.loadSettings(store), { hideContent: true, eraseAfterConfession: false, encrypted: false });
    assert.deepEqual(DataStore.loadConfessions(store), [{ date: '2026-01-02', penanceDone: null }]);
    assert.deepEqual(DataStore.loadConfessions(fakeStore()), []);
});

test('your own backup imports without loss (set REAL_BACKUP to run)', { skip: !process.env.REAL_BACKUP }, () => {
    const text = fs.readFileSync(process.env.REAL_BACKUP, 'utf8');
    const original = JSON.parse(text).sins;
    const { entries, skipped } = DataStore.parseBackup(text);
    console.log(`entries: ${original.length}, imported: ${entries.length}, skipped: ${skipped}`);
    assertMigratedWithoutLoss(original.filter(item => typeof item === 'object' && item && !Array.isArray(item)), entries);
});

test('v2 fields from an imported file get the types the screens expect', () => {
    const [entry] = DataStore.parseBackup(JSON.stringify({ sins: [{
        description: 'a', count: '3', kind: 'deed', resolution: 5,
        repair: { whom: 'X', what: 7, status: 'weird' }, redacted: 'true', checkResult: 'grave', guideItemId: 12,
    }] })).entries;
    assert.equal(entry.count, 3);
    assert.equal(entry.kind, 'deed');
    assert.equal(entry.resolution, '5');
    assert.deepEqual(entry.repair, { whom: 'X', what: '7', status: 'todo' });
    assert.equal(entry.redacted, false);
    assert.equal(entry.checkResult, null);
    assert.equal(entry.guideItemId, '12');

    const [bad] = DataStore.normalizeEntries([{ count: -2, kind: 'dream', repair: 'call mum' }]).entries;
    assert.equal(bad.count, null);
    assert.equal(bad.kind, null);
    assert.deepEqual(bad.repair, { whom: '', what: 'call mum', status: 'todo' });
    assert.equal(DataStore.normalizeEntries([{ repair: 42 }]).entries[0].repair, null);
});

test('redactEntry erases what the user wrote, keeps the facts and a repair still to do', () => {
    const entry = DataStore.normalizeEntry({
        id: 1, description: 'opis', context: 'okoliczności', resolution: 'postanowienie', date: '2026-12-01',
        severity: 'ciężki', commandment: '7', cardinal: 'chciwość', kind: 'deed', count: 2,
        confessed: true, confessedAt: '2026-12-09T10:00:00.000Z',
        repair: { whom: 'Sąsiad', what: 'oddać wiertarkę', status: 'todo' },
        guideItemId: 'c7-theft',
    });
    const redacted = DataStore.redactEntry(entry);
    assert.equal(redacted.description, '');
    assert.equal(redacted.guideItemId, null, 'the guide item would tell what the entry was about');
    assert.equal(redacted.context, '');
    assert.equal(redacted.resolution, null);
    assert.equal(redacted.redacted, true);
    assert.deepEqual(redacted.repair, entry.repair);
    ['id', 'date', 'severity', 'commandment', 'cardinal', 'kind', 'count', 'confessed', 'confessedAt'].forEach(field => {
        assert.deepEqual(redacted[field], entry[field], field);
    });
    assert.equal(entry.description, 'opis', 'the original object is not changed');

    const done = DataStore.redactEntry({ ...entry, repair: { whom: 'X', what: 'Y', status: 'done' } });
    assert.equal(done.repair, null);
});
