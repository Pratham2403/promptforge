import * as assert from 'assert';
import { parse } from '../../core/parser';
import { resolve } from '../../core/resolver';
import type { TargetDescriptor } from '../../core/models';

const CLAUDE_LIKE: TargetDescriptor = {
	id: 'claude-code',
	displayName: 'Claude',
	mentionSyntax: { filePrefix: '@', folderPrefix: '@' },
};

// A synthetic descriptor with *different* file/folder prefixes, purely to
// exercise the kind-based branch (v1's real targets use "@" for both).
const DISTINCT_PREFIX_TARGET: TargetDescriptor = {
	id: 'fake-target',
	displayName: 'Fake',
	mentionSyntax: { filePrefix: '@', folderPrefix: '#' },
};

describe('resolver', () => {
	it('converts an "@" mention to the target file prefix', () => {
		const [section] = parse(['# Section', 'See @docs/readme.md for details.'].join('\n'));

		const resolved = resolve(section, CLAUDE_LIKE);

		assert.strictEqual(resolved.text, 'See @docs/readme.md for details.');
		assert.strictEqual(resolved.targetId, 'claude-code');
	});

	it('leaves a "#" reference in prose untouched (never a mention)', () => {
		const [section] = parse(['# Section', 'See issue #docs/readme.md for details.'].join('\n'));

		const resolved = resolve(section, CLAUDE_LIKE);

		assert.strictEqual(resolved.text, 'See issue #docs/readme.md for details.');
	});

	it('picks the folder prefix for folder-shaped mentions', () => {
		const [section] = parse(['# Section', 'See @src/components and @src/index.ts.'].join('\n'));

		const resolved = resolve(section, DISTINCT_PREFIX_TARGET);

		assert.strictEqual(resolved.text, 'See #src/components and @src/index.ts.');
	});

	it('resolves multiple mentions in order without corrupting surrounding text', () => {
		const [section] = parse(['# Section', 'Combine @a/one.ts with @b/two.ts and @c/three.ts please.'].join('\n'));

		const resolved = resolve(section, CLAUDE_LIKE);

		assert.strictEqual(resolved.text, 'Combine @a/one.ts with @b/two.ts and @c/three.ts please.');
	});

	it('leaves mention-like text inside a fenced code block untouched (not extracted as a mention)', () => {
		const [section] = parse(
			['# Section', 'Real mention: @src/index.ts', '', '```js', 'this.#field and @not/a/mention', '```'].join('\n'),
		);

		const resolved = resolve(section, CLAUDE_LIKE);

		assert.ok(resolved.text.includes('this.#field and @not/a/mention'), 'code fence content should be preserved verbatim');
		assert.ok(resolved.text.includes('Real mention: @src/index.ts'));
	});

	it('(E6) normalizes CRLF to LF and trims leading/trailing whitespace', () => {
		const [section] = parse(['# Section', 'Line one.', 'Line two.', ''].join('\r\n'));

		const resolved = resolve(section, CLAUDE_LIKE);

		assert.ok(!resolved.text.includes('\r'));
		assert.strictEqual(resolved.text, resolved.text.trim());
		assert.strictEqual(resolved.text, 'Line one.\nLine two.');
	});
});
