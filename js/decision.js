// Suggests a classification from the "Check" answers. The result is a suggestion, never a verdict.
// KKK 1857: a mortal sin needs grave matter, full knowledge and deliberate consent.
// KKK 1862: light matter, or grave matter without full knowledge or consent, gives a venial sin.
const Decision = (() => {
    // Each radio answer maps to yes / partial / no.
    const ANSWER_LEVEL = {
        yes: 'yes',
        no: 'no',
        partial: 'partial',     // "Częściowo", "Wahałem się"
        limited: 'partial',     // "Ograniczona wolność"
        uncertain: 'partial',   // "Miałem wątpliwości"
    };

    // Answer to question 5 ("Was the matter serious?") or the matter of a guide item.
    const MATTER = {
        yes: 'grave',
        no: 'light',
        unknown: 'unknown',
        grave: 'grave',
        light: 'light',
        depends: 'unknown',
    };

    // Rows: combined knowledge and consent. Columns: matter.
    const DECISION_TABLE = {
        full: { grave: 'grave', light: 'venial', unknown: 'doubtful' },
        partial: { grave: 'doubtful', light: 'venial', unknown: 'doubtful' },
        none: { grave: 'venial-or-none', light: 'venial-or-none', unknown: 'venial-or-none' },
    };

    // Value stored in the entry's severity field. Old values stay Polish for compatibility.
    const SEVERITY_FOR_SUGGESTION = {
        grave: 'ciężki',
        venial: 'powszedni',
        doubtful: 'wątpliwy',
        'venial-or-none': 'powszedni',
    };

    // Two answers about one condition: "none" if either is no, "full" if both are yes.
    function combine(firstAnswer, secondAnswer) {
        const first = ANSWER_LEVEL[firstAnswer];
        const second = ANSWER_LEVEL[secondAnswer];
        if (!first || !second) return null;
        if (first === 'no' || second === 'no') return 'none';
        if (first === 'yes' && second === 'yes') return 'full';
        return 'partial';
    }

    // Questions 1 (aware) and 3 (knew it was wrong): full knowledge, KKK 1859.
    function combineKnowledge(consciousness, knowledge) {
        return combine(consciousness, knowledge);
    }

    // Questions 2 (could act otherwise) and 4 (agreed): deliberate consent, KKK 1859, 1735.
    function combineConsent(freedom, consent) {
        return combine(freedom, consent);
    }

    function combineConditions(knowledgeLevel, consentLevel) {
        if (knowledgeLevel === 'none' || consentLevel === 'none') return 'none';
        if (knowledgeLevel === 'full' && consentLevel === 'full') return 'full';
        return 'partial';
    }

    // Returns null when an answer is missing.
    function suggest({ consciousness, freedom, knowledge, consent, matter }) {
        const knowledgeLevel = combineKnowledge(consciousness, knowledge);
        const consentLevel = combineConsent(freedom, consent);
        const matterLevel = MATTER[matter];
        if (!knowledgeLevel || !consentLevel || !matterLevel) return null;

        const suggestion = DECISION_TABLE[combineConditions(knowledgeLevel, consentLevel)][matterLevel];
        return {
            suggestion,
            severity: SEVERITY_FOR_SUGGESTION[suggestion],
            knowledge: knowledgeLevel,
            consent: consentLevel,
            matter: matterLevel,
        };
    }

    return { ANSWER_LEVEL, MATTER, DECISION_TABLE, SEVERITY_FOR_SUGGESTION, combineKnowledge, combineConsent, suggest };
})();

if (typeof module !== 'undefined') module.exports = Decision;
