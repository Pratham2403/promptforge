import * as vscode from 'vscode';
import { parse } from '../core/parser';
import type { TargetDescriptor } from '../core/models';
import { isPromptDocument } from '../util/promptDocument';
import { toVscodeRange } from '../util/range';
import { INJECT_COMMAND, type InjectCommandArgs } from '../commands';

export type AvailableTarget = Pick<TargetDescriptor, 'id' | 'displayName'>;

const REPARSE_DEBOUNCE_MS = 200;

/**
 * Renders one action bar (via CodeLens) above every `#` heading (FR-3), with
 * one button per currently-available Target, or a single informational lens
 * if none are available (FR-4).
 *
 * Which targets are "available" is injected as a function rather than a
 * concrete registry dependency (Dependency-Inversion, SRS §6.3) — Phase 4
 * swaps the stub passed in `extension.ts` for the real
 * `TargetRegistry.getAvailable(...)` without any change here.
 */
export class SectionCodeLensProvider implements vscode.CodeLensProvider {
	private readonly onDidChangeCodeLensesEmitter = new vscode.EventEmitter<void>();
	readonly onDidChangeCodeLenses = this.onDidChangeCodeLensesEmitter.event;

	private reparseTimer: ReturnType<typeof setTimeout> | undefined;
	private readonly disposables: vscode.Disposable[] = [];

	constructor(private readonly getAvailableTargets: (document: vscode.TextDocument) => AvailableTarget[]) {
		this.disposables.push(
			vscode.workspace.onDidChangeTextDocument((e) => {
				if (isPromptDocument(e.document)) {
					this.scheduleRefresh();
				}
			}),
		);
	}

	provideCodeLenses(document: vscode.TextDocument): vscode.CodeLens[] {
		if (!isPromptDocument(document)) {
			return [];
		}

		const sections = parse(document.getText());
		const targets = this.getAvailableTargets(document);

		return sections.flatMap((section) => {
			const headingRange = toVscodeRange(section.headingRange);

			if (targets.length === 0) {
				return [new vscode.CodeLens(headingRange, { title: 'No AI target detected', command: '' })];
			}

			return targets.map(
				(target) =>
					new vscode.CodeLens(headingRange, {
						title: target.displayName,
						command: INJECT_COMMAND,
						arguments: [
							{ documentUri: document.uri.toString(), sectionId: section.id, targetId: target.id } satisfies InjectCommandArgs,
						],
					}),
			);
		});
	}

	/** Immediate (non-debounced) refresh — for infrequent events like terminal open/close (Phase 4). */
	refresh(): void {
		this.onDidChangeCodeLensesEmitter.fire();
	}

	private scheduleRefresh(): void {
		if (this.reparseTimer) {
			clearTimeout(this.reparseTimer);
		}
		this.reparseTimer = setTimeout(() => {
			this.reparseTimer = undefined;
			this.onDidChangeCodeLensesEmitter.fire();
		}, REPARSE_DEBOUNCE_MS);
	}

	dispose(): void {
		if (this.reparseTimer) {
			clearTimeout(this.reparseTimer);
		}
		this.onDidChangeCodeLensesEmitter.dispose();
		this.disposables.forEach((d) => d.dispose());
	}
}
