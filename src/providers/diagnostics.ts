import * as vscode from 'vscode';
import { parse } from '../core/parser';
import { findUnresolvedMentions } from '../core/diagnostics';
import { isPromptDocument } from '../util/promptDocument';
import { toVscodeRange } from '../util/range';
import type { FileIndex } from '../util/fileIndex';

const REFRESH_DEBOUNCE_MS = 300;
const DIAGNOSTIC_SOURCE = 'PromptForge';

/**
 * (E3) Squiggles `@`/`#` mentions that don't resolve to a real workspace
 * file/folder. Purely advisory (`Warning`, not `Error`) — an unresolved
 * mention is still injectable, the user may know better than the index.
 */
export class DiagnosticsController implements vscode.Disposable {
	private readonly collection = vscode.languages.createDiagnosticCollection('promptforge');
	private readonly disposables: vscode.Disposable[] = [];
	private readonly refreshTimers = new Map<string, ReturnType<typeof setTimeout>>();

	constructor(private readonly fileIndex: FileIndex) {
		this.disposables.push(
			vscode.workspace.onDidOpenTextDocument((document) => this.scheduleRefresh(document)),
			vscode.workspace.onDidChangeTextDocument((e) => this.scheduleRefresh(e.document)),
			vscode.workspace.onDidCloseTextDocument((document) => this.cancelPendingRefresh(document)),
		);
	}

	/** Re-check every open Prompt Document — e.g. after the file index rebuilds (a missing path may now exist). */
	refreshAllOpenPromptDocuments(): void {
		vscode.workspace.textDocuments.filter(isPromptDocument).forEach((document) => this.refreshNow(document));
	}

	/** Debounced per-document (keyed by URI) so editing one document can never cancel another's pending refresh. */
	private scheduleRefresh(document: vscode.TextDocument): void {
		if (!isPromptDocument(document)) {
			return;
		}
		const key = document.uri.toString();
		const pending = this.refreshTimers.get(key);
		if (pending) {
			clearTimeout(pending);
		}
		this.refreshTimers.set(
			key,
			setTimeout(() => {
				this.refreshTimers.delete(key);
				this.refreshNow(document);
			}, REFRESH_DEBOUNCE_MS),
		);
	}

	private cancelPendingRefresh(document: vscode.TextDocument): void {
		const key = document.uri.toString();
		const pending = this.refreshTimers.get(key);
		if (pending) {
			clearTimeout(pending);
			this.refreshTimers.delete(key);
		}
		this.collection.delete(document.uri);
	}

	private refreshNow(document: vscode.TextDocument): void {
		const sections = parse(document.getText());
		const knownPaths = new Set(this.fileIndex.getAll().map((entry) => entry.relativePath));
		const found = findUnresolvedMentions(sections, (path) => knownPaths.has(path));

		this.collection.set(
			document.uri,
			found.map(
				(d) => new vscode.Diagnostic(toVscodeRange(d.range), `${DIAGNOSTIC_SOURCE}: ${d.message}`, vscode.DiagnosticSeverity.Warning),
			),
		);
	}

	dispose(): void {
		this.refreshTimers.forEach((timer) => clearTimeout(timer));
		this.refreshTimers.clear();
		this.collection.dispose();
		this.disposables.forEach((d) => d.dispose());
	}
}
