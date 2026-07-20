import * as assert from 'assert';
import { normalizeExcludeGlob } from '../../util/excludeGlob';

describe('normalizeExcludeGlob', () => {
	it('prefixes a bare filename with **/ so it matches at any depth', () => {
		assert.strictEqual(normalizeExcludeGlob('.env'), '**/.env');
	});

	it('prefixes a bare directory name with **/ so it matches at any depth', () => {
		assert.strictEqual(normalizeExcludeGlob('dist'), '**/dist');
	});

	it('leaves a pattern that already contains ** untouched', () => {
		assert.strictEqual(normalizeExcludeGlob('**/.git'), '**/.git');
	});

	it('leaves a pattern that already contains a path separator untouched', () => {
		assert.strictEqual(normalizeExcludeGlob('src/generated'), 'src/generated');
	});
});
