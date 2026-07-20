/**
 * Minimal dependency-free fuzzy matcher for mention autocomplete. Returns a
 * score (higher = better) or `undefined` if `query`'s characters don't all
 * appear in order within `candidate`. Ranks: exact prefix > contiguous
 * substring > loose in-order subsequence, tie-broken by tighter/shorter
 * matches.
 */
export function fuzzyScore(candidate: string, query: string): number | undefined {
	if (query.length === 0) {
		return 0;
	}

	const c = candidate.toLowerCase();
	const q = query.toLowerCase();

	const idx = c.indexOf(q);
	if (idx !== -1) {
		return idx === 0 ? 1000 - candidate.length : 500 - idx - candidate.length * 0.01;
	}

	let qi = 0;
	let firstMatch = -1;
	let lastMatch = -1;
	for (let ci = 0; ci < c.length && qi < q.length; ci++) {
		if (c[ci] === q[qi]) {
			if (firstMatch === -1) {
				firstMatch = ci;
			}
			lastMatch = ci;
			qi++;
		}
	}
	if (qi < q.length) {
		return undefined;
	}

	const span = lastMatch - firstMatch + 1;
	return 100 - span - candidate.length * 0.01;
}
