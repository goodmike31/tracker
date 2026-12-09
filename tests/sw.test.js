const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

test('the service worker caches every script that index.html loads', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const worker = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map(match => match[1]);
    assert.ok(scripts.length > 0);
    scripts.forEach(script => {
        assert.ok(worker.includes(`'${script}'`), `sw.js does not cache ${script}`);
        assert.ok(fs.existsSync(path.join(ROOT, script)), `${script} does not exist`);
    });
    assert.ok(worker.includes("'index.html'"));
});
