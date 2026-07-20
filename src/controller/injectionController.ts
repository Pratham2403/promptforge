import * as vscode from 'vscode';
import { parse } from '../core/parser';
import { resolve } from '../core/resolver';
import { buildDetectionContext } from '../detection/terminalDetector';
import { isTerminalAdapter } from '../targets/IAdapter';
import type { TargetRegistry } from '../targets/registry';
import type { NotificationService } from '../services/notify';
import type { InjectCommandArgs } from '../commands';

/**
 * The `promptforge.inject` command handler (Flow C): looks up the section
 * and adapter, resolves the section for that target, and injects — never
 * silently failing (NFR-3).
 */
export class InjectionController {
	constructor(
		private readonly registry: TargetRegistry,
		private readonly notify: NotificationService,
	) {}

	async injectSection(args: InjectCommandArgs): Promise<void> {
		const document = await this.resolveDocument(vscode.Uri.parse(args.documentUri));
		if (!document) {
			this.notify.error('the source document could not be found.');
			return;
		}

		let section;
		try {
			section = parse(document.getText()).find((s) => s.id === args.sectionId);
		} catch (error) {
			const reason = error instanceof Error ? error.message : String(error);
			this.notify.error(`failed to parse the document: ${reason}`);
			return;
		}
		if (!section) {
			this.notify.error('that section no longer exists — the document may have changed. Try clicking the button again.');
			return;
		}

		const adapter = this.registry.get(args.targetId);
		// (E7) Availability may have changed between when the lens rendered and now — re-check before acting.
		if (!adapter || !adapter.isAvailable(buildDetectionContext())) {
			this.notify.error(`"${args.targetId}" is no longer available.`);
			return;
		}

		if (!isTerminalAdapter(adapter)) {
			this.notify.error(`"${adapter.descriptor.displayName}" does not support injection yet.`);
			return;
		}

		let resolved;
		try {
			resolved = resolve(section, adapter.descriptor);
		} catch (error) {
			const reason = error instanceof Error ? error.message : String(error);
			this.notify.error(`failed to resolve the section for "${adapter.descriptor.displayName}": ${reason}`);
			return;
		}

		try {
			await adapter.inject(resolved.text);
		} catch (error) {
			const reason = error instanceof Error ? error.message : String(error);
			this.notify.error(`injection into "${adapter.descriptor.displayName}" failed: ${reason}`);
		}
	}

	private async resolveDocument(uri: vscode.Uri): Promise<vscode.TextDocument | undefined> {
		const alreadyOpen = vscode.workspace.textDocuments.find((doc) => doc.uri.toString() === uri.toString());
		if (alreadyOpen) {
			return alreadyOpen;
		}
		try {
			return await vscode.workspace.openTextDocument(uri);
		} catch {
			return undefined;
		}
	}
}
