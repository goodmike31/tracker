const test = require('node:test');
const assert = require('node:assert/strict');
const Decision = require('../js/decision.js');

const LEVELS = ['full', 'partial', 'none'];
const MATTERS = ['grave', 'light', 'unknown'];

// Answers that produce each combined level for a pair of questions.
const KNOWLEDGE_ANSWERS = {
    full: { consciousness: 'yes', knowledge: 'yes' },
    partial: { consciousness: 'partial', knowledge: 'yes' },
    none: { consciousness: 'yes', knowledge: 'no' },
};
const CONSENT_ANSWERS = {
    full: { freedom: 'yes', consent: 'yes' },
    partial: { freedom: 'limited', consent: 'yes' },
    none: { freedom: 'no', consent: 'yes' },
};

// The rules from the plan, written independently of DECISION_TABLE.
function expectedSuggestion(knowledge, consent, matter) {
    if (knowledge === 'none' || consent === 'none') return 'venial-or-none';
    if (matter === 'light') return 'venial';
    if (knowledge === 'full' && consent === 'full' && matter === 'grave') return 'grave';
    return 'doubtful';
}

test('all 27 combinations of knowledge, consent and matter follow the rules', () => {
    let checked = 0;
    LEVELS.forEach(knowledge => LEVELS.forEach(consent => MATTERS.forEach(matter => {
        const result = Decision.suggest({ ...KNOWLEDGE_ANSWERS[knowledge], ...CONSENT_ANSWERS[consent], matter });
        assert.equal(result.suggestion, expectedSuggestion(knowledge, consent, matter), `${knowledge}/${consent}/${matter}`);
        assert.equal(result.knowledge, knowledge);
        assert.equal(result.consent, consent);
        checked += 1;
    })));
    assert.equal(checked, 27);
});

test('combineKnowledge covers all 9 answer pairs', () => {
    const expected = {
        'yes,yes': 'full', 'yes,uncertain': 'partial', 'yes,no': 'none',
        'partial,yes': 'partial', 'partial,uncertain': 'partial', 'partial,no': 'none',
        'no,yes': 'none', 'no,uncertain': 'none', 'no,no': 'none',
    };
    Object.entries(expected).forEach(([pair, level]) => {
        const [consciousness, knowledge] = pair.split(',');
        assert.equal(Decision.combineKnowledge(consciousness, knowledge), level, pair);
    });
});

test('combineConsent covers all 9 answer pairs', () => {
    const expected = {
        'yes,yes': 'full', 'yes,partial': 'partial', 'yes,no': 'none',
        'limited,yes': 'partial', 'limited,partial': 'partial', 'limited,no': 'none',
        'no,yes': 'none', 'no,partial': 'none', 'no,no': 'none',
    };
    Object.entries(expected).forEach(([pair, level]) => {
        const [freedom, consent] = pair.split(',');
        assert.equal(Decision.combineConsent(freedom, consent), level, pair);
    });
});

test('examples written out in full', () => {
    const allYes = { consciousness: 'yes', freedom: 'yes', knowledge: 'yes', consent: 'yes' };
    assert.equal(Decision.suggest({ ...allYes, matter: 'yes' }).severity, 'ciężki');
    assert.equal(Decision.suggest({ ...allYes, matter: 'no' }).severity, 'powszedni');
    assert.equal(Decision.suggest({ ...allYes, matter: 'unknown' }).severity, 'wątpliwy');
    assert.equal(Decision.suggest({ ...allYes, consent: 'partial', matter: 'yes' }).suggestion, 'doubtful');
    assert.equal(Decision.suggest({ ...allYes, knowledge: 'no', matter: 'yes' }).suggestion, 'venial-or-none');
    assert.equal(Decision.suggest({ ...allYes, knowledge: 'no', matter: 'yes' }).severity, 'powszedni');
});

test('guide item matter maps like question 5', () => {
    const allYes = { consciousness: 'yes', freedom: 'yes', knowledge: 'yes', consent: 'yes' };
    assert.equal(Decision.suggest({ ...allYes, matter: 'grave' }).suggestion, 'grave');
    assert.equal(Decision.suggest({ ...allYes, matter: 'light' }).suggestion, 'venial');
    assert.equal(Decision.suggest({ ...allYes, matter: 'depends' }).suggestion, 'doubtful');
});

test('a missing or unknown answer gives no suggestion', () => {
    const allYes = { consciousness: 'yes', freedom: 'yes', knowledge: 'yes', consent: 'yes', matter: 'yes' };
    ['consciousness', 'freedom', 'knowledge', 'consent', 'matter'].forEach(field => {
        assert.equal(Decision.suggest({ ...allYes, [field]: undefined }), null, field);
        assert.equal(Decision.suggest({ ...allYes, [field]: 'maybe' }), null, field);
    });
});

test('the app never suggests "grave" without grave matter and both conditions full', () => {
    LEVELS.forEach(knowledge => LEVELS.forEach(consent => MATTERS.forEach(matter => {
        const { suggestion } = Decision.suggest({ ...KNOWLEDGE_ANSWERS[knowledge], ...CONSENT_ANSWERS[consent], matter });
        if (suggestion === 'grave') {
            assert.deepEqual([knowledge, consent, matter], ['full', 'full', 'grave']);
        }
    })));
});
