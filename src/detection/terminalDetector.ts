import * as vscode from 'vscode';
import { matchesAnyPattern } from '../util/nameMatch';

export interface TerminalInfo {
	readonly terminal: vscode.Terminal;
	readonly name: string;
}

/** Snapshot of open terminals used to decide Target availability (FR-8). */
export interface DetectionContext {
	readonly terminals: readonly TerminalInfo[];
	readonly activeTerminal: vscode.Terminal | undefined;
}

/**
 * Builds/refreshes DetectionContext from `window.terminals` and fires
 * `onDidChange` on open/close/active-change/shell-integration-change (FR-8).
 *
 * No process introspection is possible (§2.4) — availability is inferred
 * purely from terminal names. VS Code also has no public "terminal renamed"
 * event, so a manual rename between these events won't be observed
 * immediately; acceptable since CLI-launched terminal names are set once at
 * creation and rarely renamed afterward.
 */
export class TerminalDetector implements vscode.Disposable {
	private readonly onDidChangeEmitter = new vscode.EventEmitter<void>();
	readonly onDidChange = this.onDidChangeEmitter.event;
	private readonly disposables: vscode.Disposable[] = [];

	constructor() {
		this.disposables.push(
			vscode.window.onDidOpenTerminal(() => this.onDidChangeEmitter.fire()),
			vscode.window.onDidCloseTerminal(() => this.onDidChangeEmitter.fire()),
			vscode.window.onDidChangeActiveTerminal(() => this.onDidChangeEmitter.fire()),
			vscode.window.onDidChangeTerminalShellIntegration(() => this.onDidChangeEmitter.fire()),
			vscode.window.onDidChangeActiveTextEditor(() => this.onDidChangeEmitter.fire()),
		);
	}

	buildContext(): DetectionContext {
		return buildDetectionContext();
	}

	dispose(): void {
		this.onDidChangeEmitter.dispose();
		this.disposables.forEach((d) => d.dispose());
	}
}

/**
 * Standalone snapshot builder (also used by `TerminalDetector.buildContext`)
 * so adapters can grab a fresh context at injection time — e.g. to re-check
 * availability (E7) or pick a terminal (E4) — without needing a detector
 * instance threaded through their `inject()` call.
 */
export function buildDetectionContext(): DetectionContext {
	const terminals: TerminalInfo[] = vscode.window.terminals.map((terminal) => ({
		terminal,
		name: terminal.name,
	}));
	return { terminals, activeTerminal: vscode.window.activeTerminal };
}

/** Terminals (in `window.terminals` order, i.e. creation order) whose name matches any pattern. */
export function findMatchingTerminals(ctx: DetectionContext, patterns: readonly string[]): TerminalInfo[] {
	return ctx.terminals.filter((info) => matchesAnyPattern(info.name, patterns));
}

export type TerminalPickResult =
	| { readonly kind: 'found'; readonly info: TerminalInfo }
	| { readonly kind: 'none' }
	| { readonly kind: 'ambiguous'; readonly candidates: TerminalInfo[] };

/**
 * (E4) Tie-break rule: active terminal if it matches, else the single
 * remaining match if there's exactly one, else prompt the user (QuickPick,
 * handled by the caller via the 'ambiguous' result). Two or more non-active
 * matches is a genuine ambiguity — there is no further signal to break the
 * tie on, so the user is asked rather than guessed for.
 */
export function pickTerminal(ctx: DetectionContext, patterns: readonly string[]): TerminalPickResult {
	const matches = findMatchingTerminals(ctx, patterns);
	if (matches.length === 0) {
		return { kind: 'none' };
	}

	const activeMatch = matches.find((m) => m.terminal === ctx.activeTerminal);
	if (activeMatch) {
		return { kind: 'found', info: activeMatch };
	}

	if (matches.length === 1) {
		return { kind: 'found', info: matches[0] };
	}

	return { kind: 'ambiguous', candidates: matches };
}
