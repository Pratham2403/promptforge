import * as vscode from 'vscode';
import { PROMPT_DOCUMENT_SELECTOR } from './util/promptDocument';
import { SectionCodeLensProvider } from './providers/codeLensProvider';
import { INJECT_COMMAND, type InjectCommandArgs } from './commands';
import { TargetRegistry } from './targets/registry';
import { ClaudeCodeAdapter } from './targets/terminal/claude';
import { CodexAdapter } from './targets/terminal/codex';
import { TerminalDetector } from './detection/terminalDetector';
import { InjectionController } from './controller/injectionController';
import { NotificationService } from './services/notify';
import { FileIndex } from './util/fileIndex';
import { MENTION_TRIGGER_CHARACTER, MentionCompletionProvider } from './providers/completionProvider';
import { ConfigService, affectsPromptForgeConfig } from './services/config';
import { DiagnosticsController } from './providers/diagnostics';

export function activate(context: vscode.ExtensionContext) {
	const config = new ConfigService();
	const notify = new NotificationService();

	const registry = new TargetRegistry();
	registry.register(new ClaudeCodeAdapter(config, notify));
	registry.register(new CodexAdapter(config, notify));

	const detector = new TerminalDetector();
	context.subscriptions.push(detector);

	const codeLensProvider = new SectionCodeLensProvider(() =>
		registry.getAvailable(detector.buildContext()).map((adapter) => ({
			id: adapter.descriptor.id,
			displayName: adapter.descriptor.displayName,
		})),
	);
	context.subscriptions.push(
		codeLensProvider,
		vscode.languages.registerCodeLensProvider(PROMPT_DOCUMENT_SELECTOR, codeLensProvider),
	);
	// Terminal open/close/rename(-ish)/active-change should refresh which target buttons show (FR-8).
	context.subscriptions.push(detector.onDidChange(() => codeLensProvider.refresh()));
	// Enabling/disabling a target or editing its name patterns should refresh availability too (FR-13/14).
	context.subscriptions.push(
		vscode.workspace.onDidChangeConfiguration((e) => {
			if (affectsPromptForgeConfig(e)) {
				codeLensProvider.refresh();
			}
		}),
	);

	const injectionController = new InjectionController(registry, notify);
	context.subscriptions.push(
		vscode.commands.registerCommand(INJECT_COMMAND, (args: InjectCommandArgs) => injectionController.injectSection(args)),
	);

	const fileIndex = new FileIndex(notify);
	context.subscriptions.push(fileIndex);
	context.subscriptions.push(
		vscode.languages.registerCompletionItemProvider(
			PROMPT_DOCUMENT_SELECTOR,
			new MentionCompletionProvider(fileIndex, () => config.getAutocompleteMaxResults()),
			MENTION_TRIGGER_CHARACTER,
		),
	);

	const diagnosticsController = new DiagnosticsController(fileIndex);
	context.subscriptions.push(diagnosticsController);
	// Covers the initial build too: onDidChange fires once the constructor's first rebuild completes.
	context.subscriptions.push(fileIndex.onDidChange(() => diagnosticsController.refreshAllOpenPromptDocuments()));
}

export function deactivate() {}
