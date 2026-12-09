const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const GuideData = require('../js/guide-data.js');
const Decision = require('../js/decision.js');

const AUDIT = fs.readFileSync(path.join(__dirname, '..', 'docs', 'audyt-tresci.md'), 'utf8');

function kkkNumbers(text) {
    return (text.match(/\b\d{4}\b/g) || []).map(Number).filter(number => number >= 1 && number <= 2865);
}

function citedText(item) {
    return [item.kkk, item.notePl, item.noteEn].filter(Boolean).join(' ');
}

test('every item has a unique id, a known matter and text in both languages', () => {
    const ids = new Set();
    GuideData.allItems().forEach(item => {
        assert.ok(!ids.has(item.id), `duplicate id ${item.id}`);
        ids.add(item.id);
        assert.ok(GuideData.MATTERS.includes(item.matter), item.id);
        assert.ok(item.pl && item.en, item.id);
        assert.equal(Boolean(item.notePl), Boolean(item.noteEn), `note in one language only: ${item.id}`);
    });
});

test('all ten commandments are covered', () => {
    assert.deepEqual(GuideData.COMMANDMENTS.map(commandment => commandment.number),
        ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']);
});

test('only hints may go without a KKK number', () => {
    GuideData.allItems().filter(item => !item.kkk).forEach(item => {
        assert.equal(item.tip, true, `${item.id} has no KKK number and is not marked as a hint`);
    });
});

test('every cited KKK number was checked in the content audit', () => {
    const verified = new Set(kkkNumbers(AUDIT));
    GuideData.allItems().forEach(item => {
        kkkNumbers(citedText(item)).forEach(number => {
            assert.ok(verified.has(number), `${item.id} cites KKK ${number}, which the audit does not cover`);
        });
    });
});

test('every item matter works with the decision table', () => {
    const allYes = { consciousness: 'yes', freedom: 'yes', knowledge: 'yes', consent: 'yes' };
    GuideData.allItems().forEach(item => {
        assert.ok(Decision.suggest({ ...allYes, matter: item.matter }), item.id);
    });
});

test('items the audit asked to remove are gone', () => {
    const texts = GuideData.allItems().map(item => item.pl.toLowerCase());
    ['drobne prace domowe', 'mimowolne pożądanie', 'nieczyste marzenia', 'odrzucone'].forEach(removed => {
        assert.ok(!texts.some(text => text.includes(removed)), removed);
    });
});

test('findItem returns the commandment number and null for unknown ids', () => {
    assert.equal(GuideData.findItem('c5-hatred').commandment, '5');
    assert.equal(GuideData.findItem('c5-hatred').matter, 'grave');
    assert.equal(GuideData.findItem('no-such-item'), null);
});

test('roots follow KKK 1866 order and keep the stored values of old data', () => {
    assert.deepEqual(GuideData.ROOTS.map(root => root.value),
        ['pycha', 'chciwość', 'zazdrość', 'gniew', 'nieczystość', 'obżarstwo', 'lenistwo']);
});

test('root signs: only hints go without a KKK number, cited numbers were audited', () => {
    const verified = new Set(kkkNumbers(AUDIT));
    GuideData.ROOTS.forEach(root => {
        [root, ...root.signs].forEach(entry => {
            assert.ok(entry.pl && entry.en, root.value);
            if (!entry.kkk) assert.equal(entry.tip, true, `${root.value}: ${entry.pl}`);
            kkkNumbers(`${citedText(entry)} ${entry.pl} ${entry.en}`).forEach(number => {
                assert.ok(verified.has(number), `${root.value} cites KKK ${number}, which the audit does not cover`);
            });
        });
    });
});

test('root hints on guide items name an existing root', () => {
    const rootValues = GuideData.ROOTS.map(root => root.value);
    GuideData.allItems().filter(item => item.root).forEach(item => {
        assert.ok(rootValues.includes(item.root), item.id);
    });
});

test('scripture questions: a reference and a question in both languages, no quotation', () => {
    assert.ok(GuideData.SCRIPTURE_QUESTIONS.length >= 7);
    GuideData.SCRIPTURE_QUESTIONS.forEach(question => {
        assert.match(question.refPl, /^\d?\s?[A-ZŁ][a-z]* \d+,\d+-\d+$/, question.refPl);
        assert.match(question.refEn, /^\d?\s?[A-Z][a-z]* \d+:\d+-\d+$/, question.refEn);
        assert.ok(question.pl.endsWith('?') && question.en.endsWith('?'), question.refPl);
    });
});
