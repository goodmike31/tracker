const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I18N = require('../js/i18n.js');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const appJs = fs.readFileSync(path.join(ROOT, 'js', 'app.js'), 'utf8');

test('Polish and English have the same keys', () => {
    const polish = Object.keys(I18N.STRINGS.pl).sort();
    const english = Object.keys(I18N.STRINGS.en).sort();
    assert.deepEqual(polish.filter(key => !english.includes(key)), [], 'missing in English');
    assert.deepEqual(english.filter(key => !polish.includes(key)), [], 'missing in Polish');
});

test('every key that index.html uses exists', () => {
    const used = [...html.matchAll(/data-i18n(?:-[a-z-]+)?="([^"]+)"/g)].map(match => match[1]);
    assert.ok(used.length > 50, 'the pattern finds the keys');
    assert.deepEqual(used.filter(key => !(key in I18N.STRINGS.pl)), []);
});

// The text in index.html shows before the scripts run and is what a reader of the HTML sees,
// so it must be the Polish string, not an older wording.
test('the text in index.html equals the Polish string', () => {
    const normalize = text => text.replace(/\s+/g, ' ').trim();
    const elements = [...html.matchAll(/<([a-z0-9]+)\b[^>]*\bdata-i18n="([^"]+)"[^>]*>([^<]*)<\/\1>/g)];
    // The pattern reads only elements with plain text inside; one with a child tag must fail, not be skipped.
    assert.equal(elements.length, (html.match(/\bdata-i18n="/g) || []).length, 'every data-i18n element is plain text');
    const different = elements
        .filter(([, , key, text]) => normalize(text) !== normalize(I18N.STRINGS.pl[key] || ''))
        .map(([, , key]) => key);
    assert.deepEqual(different, []);
});

test('every placeholder in index.html equals the Polish string', () => {
    const fields = [...html.matchAll(/<[^>]*\bdata-i18n-placeholder="([^"]+)"[^>]*>/g)];
    assert.ok(fields.length > 0, 'the pattern finds the fields');
    const different = fields
        .filter(([tag, key]) => (tag.match(/\splaceholder="([^"]*)"/) || [])[1] !== I18N.STRINGS.pl[key])
        .map(([, key]) => key);
    assert.deepEqual(different, []);
});

// Only literal keys; keys built at run time (for example `kind.${kind}`) are not checked here.
test('every literal key that app.js passes to t() exists', () => {
    const used = [...appJs.matchAll(/\bt\('([^']+)'/g)].map(match => match[1]);
    assert.ok(used.length > 50, 'the pattern finds the keys');
    assert.deepEqual(used.filter(key => !(key in I18N.STRINGS.pl)), []);
});
