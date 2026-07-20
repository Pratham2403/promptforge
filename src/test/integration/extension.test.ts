import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import { INJECT_COMMAND, type InjectCommandArgs } from '../../commands';
import { DEFAULT_NAME_PATTERNS as CLAUDE_DEFAULT_PATTERNS } from '../../targets/terminal/claude';
import { DEFAULT_NAME_PATTERNS as CODEX_DEFAULT_PATTERNS } from '../../targets/terminal/codex';

const FIXTURE_PATH = path.join(__dirname, 'fixtures', 'sample.prompts.md');

suite('PromptForge integration', () => {
	let document: vscode.TextDocument;

	// Opening the fixture (a real *.prompts.md file) is what triggers
	// activation (onLanguage:markdown) — must happen before any test that
	// expects the extension to already be active.
	suiteSetup(async () => {
		document = await vscode.workspace.openTextDocument(vscode.Uri.file(FIXTURE_PATH));
		await vscode.window.showTextDocument(document);
	});

	test('activates and registers the inject command', async () => {
		// Invoke directly rather than checking vscode.commands.getCommands(true):
		// that list is populated via a separate IPC round-trip and can lag just
		// behind a registration that happened moments ago in this same test run,
		// which is a timing race, not a real absence. Direct invocation with a
		// deliberately-unresolvable section id also exercises the "never
		// silently fail" (NFR-3) error path — it should resolve cleanly (a
		// notification, not a thrown "command not found").
		await assert.doesNotReject(
			Promise.resolve(
				vscode.commands.executeCommand(INJECT_COMMAND, {
					documentUri: document.uri.toString(),
					sectionId: 'no-such-section',
					targetId: 'claude-code',
				} satisfies InjectCommandArgs),
			),
		);
	});

	test('renders one CodeLens per # section (informational, since no target terminal is open)', async () => {
		const lenses = await vscode.commands.executeCommand<vscode.CodeLens[]>('vscode.executeCodeLensProvider', document.uri);

		assert.strictEqual(lenses.length, 2, 'expected one lens for "Alpha Section" and one for "Beta Section"');
		for (const lens of lenses) {
			assert.strictEqual(lens.command?.title, 'No AI target detected');
		}
	});

	test('completion provider suggests a real workspace file for an @ mention', async () => {
		// Position right after "@pack" on line 1 ("Reference @package.json here.").
		const position = new vscode.Position(1, 'Reference @pack'.length);

		const list = await vscode.commands.executeCommand<vscode.CompletionList>(
			'vscode.executeCompletionItemProvider',
			document.uri,
			position,
		);

		const labels = list.items.map((item) => (typeof item.label === 'string' ? item.label : item.label.label));
		assert.ok(labels.includes('package.json'), `expected "package.json" among completions, got: ${labels.join(', ')}`);
	});

	test("adapter default name patterns match package.json's contributed default (single source of truth guard)", () => {
		const packageJsonPath = path.join(__dirname, '..', '..', '..', 'package.json');
		const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
		const contributedDefault = pkg.contributes.configuration.properties['promptforge.targets'].default;

		assert.deepStrictEqual(contributedDefault['claude-code'].terminalNamePatterns, CLAUDE_DEFAULT_PATTERNS);
		assert.deepStrictEqual(contributedDefault['codex'].terminalNamePatterns, CODEX_DEFAULT_PATTERNS);
	});
});
