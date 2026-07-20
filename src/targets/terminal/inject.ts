import * as vscode from 'vscode';
import { buildDetectionContext, pickTerminal, type TerminalInfo } from '../../detection/terminalDetector';
import type { NotificationService } from '../../services/notify';
import { buildInjectionPayload } from './injectionPayload';

/**
 * Pastes `text` into the target terminal's input without submitting it.
 *
 * @param revealTerminal whether to also move keyboard focus to the terminal
 * @param clearInputSequence target-specific control bytes to send first so a
 * repeat injection replaces rather than appends. Each target's CLI has its
 * own (or no) binding for this — there is no generic terminal escape that
 * clears an arbitrary program's input — so it's supplied per-adapter rather
 * than assumed here. Omit if the target has no known safe clear sequence.
 */
export async function injectIntoTerminal(
	info: TerminalInfo,
	text: string,
	revealTerminal = true,
	clearInputSequence = '',
): Promise<void> {
	info.terminal.show(!revealTerminal);
	info.terminal.sendText(buildInjectionPayload(text, clearInputSequence), false);
}

/**
 * Picks which terminal to inject into (E4), surfacing a QuickPick when
 * genuinely ambiguous and an error message (NFR-3) when none match at all.
 * Shared by every ITerminalAdapter's `inject()`.
 */
export async function resolveTargetTerminal(
	displayName: string,
	namePatterns: readonly string[],
	notify: NotificationService,
): Promise<TerminalInfo | undefined> {
	const pick = pickTerminal(buildDetectionContext(), namePatterns);

	switch (pick.kind) {
		case 'found':
			return pick.info;
		case 'none':
			notify.error(`no terminal matching "${displayName}" was found. Open one and try again.`);
			return undefined;
		case 'ambiguous': {
			const selection = await vscode.window.showQuickPick(
				pick.candidates.map((candidate) => ({ label: candidate.name, candidate })),
				{ placeHolder: `Multiple ${displayName} terminals found — pick one to inject into` },
			);
			return selection?.candidate;
		}
	}
}
