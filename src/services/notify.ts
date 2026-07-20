import * as vscode from 'vscode';

/**
 * Thin facade over `window.showXMessage` (NFR-3, DRY) — keeps all
 * user-facing messaging in one place so wording/behavior stays consistent
 * and is easy to extend (e.g. "Show details" actions) without touching
 * every call site.
 */
export class NotificationService {
	error(message: string): void {
		vscode.window.showErrorMessage(`PromptForge: ${message}`);
	}

	info(message: string): void {
		vscode.window.showInformationMessage(`PromptForge: ${message}`);
	}
}
