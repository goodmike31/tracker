// Recurring patterns instead of statistics: no numbers, no ranking (KKK 1784: free from false guilt).
// Shows what comes back most often in the last days, so it can lead to a concrete resolution (KKK 1451).
const Patterns = (() => {
    const WINDOW_DAYS = 90;
    const MINIMUM_ENTRIES = 3;

    function entriesInWindow(entries, now, days) {
        const cutoff = new Date(now);
        cutoff.setDate(cutoff.getDate() - days);
        return entries.filter(entry => {
            const date = new Date(entry.date);
            return !Number.isNaN(date.getTime()) && date >= cutoff && date <= now;
        });
    }

    // All values that share the highest count; ties are returned together, in first-seen order.
    function mostFrequent(values) {
        const counts = new Map();
        values.filter(Boolean).forEach(value => counts.set(value, (counts.get(value) || 0) + 1));
        if (counts.size === 0) return [];
        const highest = Math.max(...counts.values());
        return [...counts.keys()].filter(value => counts.get(value) === highest);
    }

    function findPatterns(entries, now = new Date(), days = WINDOW_DAYS) {
        const recent = entriesInWindow(entries, now, days);
        if (recent.length < MINIMUM_ENTRIES) {
            return { enough: false, commandments: [], roots: [] };
        }
        return {
            enough: true,
            commandments: mostFrequent(recent.map(entry => entry.commandment)),
            roots: mostFrequent(recent.map(entry => entry.cardinal)),
        };
    }

    return { WINDOW_DAYS, MINIMUM_ENTRIES, findPatterns };
})();

if (typeof module !== 'undefined') module.exports = Patterns;
