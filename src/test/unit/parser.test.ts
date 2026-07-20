import * as assert from 'assert';
import { parse } from '../../core/parser';

describe('parser', () => {
	it('splits into sections at each # heading', () => {
		const doc = ['# First Section', 'Body one.', '', '# Second Section', 'Body two.', ''].join('\n');

		const sections = parse(doc);

		assert.strictEqual(sections.length, 2);
		assert.strictEqual(sections[0].title, 'First Section');
		assert.strictEqual(sections[1].title, 'Second Section');
	});

	it('treats ## / ### sub-headings as nested content, not new section boundaries', () => {
		const doc = ['# Real Section', 'Intro.', '', '## Sub-heading', 'Nested content.', '', '### Even deeper', 'More content.'].join(
			'\n',
		);

		const sections = parse(doc);

		assert.strictEqual(sections.length, 1);
		assert.ok(sections[0].rawBody.includes('## Sub-heading'));
		assert.ok(sections[0].rawBody.includes('### Even deeper'));
	});

	it('(E2) returns an empty list when there is no # heading anywhere', () => {
		const doc = ['Some preamble text with no heading at all.'].join('\n');

		const sections = parse(doc);

		assert.strictEqual(sections.length, 0);
	});

	it('(E1) does not split on a # heading inside a fenced code block', () => {
		const doc = ['# Real Section', 'Some intro.', '', '```md', '# not a real heading', '```', '', 'More body text.'].join('\n');

		const sections = parse(doc);

		assert.strictEqual(sections.length, 1);
		assert.strictEqual(sections[0].title, 'Real Section');
		assert.ok(sections[0].rawBody.includes('# not a real heading'), 'code-fenced heading text should remain in rawBody');
	});

	it('extracts @ mentions from prose but not from code spans/fences', () => {
		const doc = [
			'# Section',
			'Look at @src/index.ts and also #docs/readme.md for details.',
			'Inline code `this.#field` should not become a mention.',
			'',
			'```js',
			'this.#privateField and @not/a/mention',
			'```',
		].join('\n');

		const sections = parse(doc);
		const mentions = sections[0].mentions;

		assert.deepStrictEqual(
			mentions.map((m) => m.raw),
			['@src/index.ts'],
		);
		assert.strictEqual(mentions[0].relativePath, 'src/index.ts');
		assert.strictEqual(mentions[0].kind, 'file');
	});

	it('(regression) does not treat a "#" reference in prose as a mention', () => {
		const doc = ['# Section', 'See issue #123 and #docs/readme.md for context.'].join('\n');

		const sections = parse(doc);

		assert.deepStrictEqual(sections[0].mentions, []);
	});

	it('guesses folder kind for extension-less paths', () => {
		const doc = ['# Section', 'See @src/components for the UI code.'].join('\n');

		const sections = parse(doc);

		assert.strictEqual(sections[0].mentions[0].kind, 'folder');
	});

	it('produces stable, unique ids across sections', () => {
		const doc = ['# Alpha', 'a', '', '# Beta', 'b'].join('\n');

		const sections = parse(doc);

		assert.notStrictEqual(sections[0].id, sections[1].id);
		const reparsed = parse(doc);
		assert.strictEqual(reparsed[0].id, sections[0].id);
	});

	it('rawBody excludes the heading line itself', () => {
		const doc = ['# Section', 'Body only, no heading text here.'].join('\n');

		const sections = parse(doc);

		assert.ok(!sections[0].rawBody.includes('# Section'));
		assert.ok(sections[0].rawBody.includes('Body only'));
	});
});
