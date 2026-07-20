import * as assert from 'assert';
import { parse } from '../../core/parser';
import { findUnresolvedMentions } from '../../core/diagnostics';

describe('findUnresolvedMentions', () => {
	it('flags a mention whose path is not in the known set', () => {
		const [section] = parse(['# Section', 'See @does/not/exist.ts for details.'].join('\n'));

		const diagnostics = findUnresolvedMentions([section], (path) => path === 'src/index.ts');

		assert.strictEqual(diagnostics.length, 1);
		assert.match(diagnostics[0].message, /does\/not\/exist\.ts/);
		assert.deepStrictEqual(diagnostics[0].range, section.mentions[0].range);
	});

	it('does not flag a mention whose path is known', () => {
		const [section] = parse(['# Section', 'See @src/index.ts for details.'].join('\n'));

		const diagnostics = findUnresolvedMentions([section], (path) => path === 'src/index.ts');

		assert.strictEqual(diagnostics.length, 0);
	});

	it('returns nothing for sections with no mentions', () => {
		const [section] = parse(['# Section', 'No mentions here.'].join('\n'));

		const diagnostics = findUnresolvedMentions([section], () => false);

		assert.strictEqual(diagnostics.length, 0);
	});
});
