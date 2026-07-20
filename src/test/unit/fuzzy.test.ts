import * as assert from 'assert';
import { fuzzyScore } from '../../util/fuzzy';

describe('fuzzyScore', () => {
	it('returns 0 for an empty query (matches everything)', () => {
		assert.strictEqual(fuzzyScore('src/index.ts', ''), 0);
	});

	it('returns undefined when a query character is missing', () => {
		assert.strictEqual(fuzzyScore('src/index.ts', 'xyz'), undefined);
	});

	it('scores an exact prefix match higher than a mid-string substring match', () => {
		const prefixScore = fuzzyScore('index.ts', 'ind');
		const midScore = fuzzyScore('src/index.ts', 'ind');
		assert.ok(prefixScore !== undefined && midScore !== undefined);
		assert.ok(prefixScore > midScore);
	});

	it('scores a contiguous substring match higher than a loose subsequence match', () => {
		const substringScore = fuzzyScore('src/index.ts', 'dex');
		const subsequenceScore = fuzzyScore('src/index.ts', 'sdx');
		assert.ok(substringScore !== undefined && subsequenceScore !== undefined);
		assert.ok(substringScore > subsequenceScore);
	});

	it('is case-insensitive', () => {
		assert.strictEqual(fuzzyScore('Src/Index.ts', 'index'), fuzzyScore('src/index.ts', 'index'));
	});
});
