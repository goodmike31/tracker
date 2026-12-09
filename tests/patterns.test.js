const test = require('node:test');
const assert = require('node:assert/strict');
const Patterns = require('../js/patterns.js');

const NOW = new Date('2026-12-09T12:00:00');

function entry(date, commandment, cardinal = '') {
    return { date, commandment, cardinal };
}

test('no data and fewer than 3 entries give no pattern', () => {
    assert.deepEqual(Patterns.findPatterns([], NOW), { enough: false, commandments: [], roots: [] });
    const two = [entry('2026-12-01', '5'), entry('2026-12-02', '5')];
    assert.equal(Patterns.findPatterns(two, NOW).enough, false);
});

test('the most frequent commandment and root in the window', () => {
    const entries = [
        entry('2026-12-01', '5', 'gniew'),
        entry('2026-12-02', '5', 'gniew'),
        entry('2026-12-03', '8', 'pycha'),
    ];
    const result = Patterns.findPatterns(entries, NOW);
    assert.equal(result.enough, true);
    assert.deepEqual(result.commandments, ['5']);
    assert.deepEqual(result.roots, ['gniew']);
});

test('ties are shown together', () => {
    const entries = [entry('2026-12-01', '5'), entry('2026-12-02', '8'), entry('2026-12-03', '1')];
    assert.deepEqual(Patterns.findPatterns(entries, NOW).commandments, ['5', '8', '1']);
});

test('entries older than 90 days or in the future do not count', () => {
    const entries = [
        entry('2026-08-01', '1'), entry('2026-08-02', '1'), entry('2026-08-03', '1'),
        entry('2026-12-01', '5'), entry('2026-12-02', '5'), entry('2026-12-03', '8'),
        entry('2027-01-01', '1'), entry('not a date', '1'),
    ];
    assert.deepEqual(Patterns.findPatterns(entries, NOW).commandments, ['5']);
});

test('entries without a root give no root pattern', () => {
    const entries = [entry('2026-12-01', '5'), entry('2026-12-02', '5'), entry('2026-12-03', '8')];
    assert.deepEqual(Patterns.findPatterns(entries, NOW).roots, []);
});
