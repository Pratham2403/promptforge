import * as assert from 'assert';
import type { TextDocument } from 'vscode';
import { isPromptDocument } from '../../util/promptDocument';

function fakeDocument(languageId: string, fileName: string): TextDocument {
	return { languageId, fileName } as TextDocument;
}

describe('isPromptDocument', () => {
	it('accepts a markdown document ending in .prompts.md', () => {
		assert.strictEqual(isPromptDocument(fakeDocument('markdown', '/repo/foo.prompts.md')), true);
	});

	it('rejects a markdown document that is not .prompts.md', () => {
		assert.strictEqual(isPromptDocument(fakeDocument('markdown', '/repo/foo.md')), false);
	});

	it('rejects a .prompts.md-named file with a non-markdown languageId', () => {
		assert.strictEqual(isPromptDocument(fakeDocument('plaintext', '/repo/foo.prompts.md')), false);
	});

	it('rejects a file that merely contains ".prompts.md" without ending in it', () => {
		assert.strictEqual(isPromptDocument(fakeDocument('markdown', '/repo/foo.prompts.md.bak')), false);
	});

	it('is case-sensitive on the file extension', () => {
		assert.strictEqual(isPromptDocument(fakeDocument('markdown', '/repo/FOO.PROMPTS.MD')), false);
	});

	it('does not match VS Code\'s native *.prompt.md (single "s") as a Prompt Document', () => {
		assert.strictEqual(isPromptDocument(fakeDocument('markdown', '/repo/foo.prompt.md')), false);
	});
});
