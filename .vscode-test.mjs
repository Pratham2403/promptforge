import { defineConfig } from '@vscode/test-cli';

export default defineConfig({
	// Only the integration suite: it uses the TDD (suite/test) interface that
	// this runner's mocha instance expects. The pure unit tests under
	// out/test/unit use BDD (describe/it) instead and run via `npm run
	// test:unit` with plain mocha — mixing the two interfaces in one mocha
	// run throws ("describe is not defined").
	files: 'out/test/integration/**/*.test.js',
	// Open the repo itself as the test workspace so workspace.findFiles has
	// real content (package.json, tsconfig.json, ...) for the completion-
	// provider integration test to match against.
	workspaceFolder: '.',
});
