import * as assert from 'assert';
import { buildInjectionPayload } from '../../targets/terminal/injectionPayload';

const BRACKETED_PASTE_START = '\x1b[200~';
const BRACKETED_PASTE_END = '\x1b[201~';

describe('buildInjectionPayload', () => {
	it('wraps the text in bracketed-paste markers with no clear sequence by default', () => {
		assert.strictEqual(buildInjectionPayload('hello'), `${BRACKETED_PASTE_START}hello${BRACKETED_PASTE_END}`);
	});

	it('prepends the clear sequence before the bracketed-paste markers when supplied', () => {
		assert.strictEqual(buildInjectionPayload('hello', '\x03'), `\x03${BRACKETED_PASTE_START}hello${BRACKETED_PASTE_END}`);
	});

	it('preserves interior newlines verbatim rather than converting them', () => {
		const text = 'Delete the folder.\n@src/\n@tp.md\n@OAUTH.md';
		const payload = buildInjectionPayload(text);
		assert.ok(payload.includes(text), 'multi-line body must appear unmodified inside the markers');
	});

	it('never appends a trailing newline or Enter after the closing marker', () => {
		const payload = buildInjectionPayload('hello');
		assert.ok(payload.endsWith(BRACKETED_PASTE_END), 'payload must end exactly at the closing bracketed-paste marker');
	});
});
