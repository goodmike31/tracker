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

// Only literal keys; keys built at run time (for example `kind.${kind}`) are not checked here.
test('every literal key that app.js passes to t() exists', () => {
    const used = [...appJs.matchAll(/\bt\('([^']+)'/g)].map(match => match[1]);
    assert.ok(used.length > 50, 'the pattern finds the keys');
    assert.deepEqual(used.filter(key => !(key in I18N.STRINGS.pl)), []);
});
