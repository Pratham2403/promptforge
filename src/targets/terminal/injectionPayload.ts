/**
 * Bracketed paste mode (DEC 2004) markers. A paste-aware program treats
 * everything between them as one literal block, so an interior newline is
 * inserted rather than read as a submitted Enter. VS Code only applies
 * these for internal pastes — the extension `sendText` API never does — so
 * we emit them ourselves to match a genuine Ctrl+V byte-for-byte.
 */
const BRACKETED_PASTE_START = '\x1b[200~';
const BRACKETED_PASTE_END = '\x1b[201~';

/**
 * Builds the exact bytes written to a terminal's input (via `sendText`) to
 * paste `text` without submitting it, optionally clearing whatever's already
 * there first. Pure — no vscode dependency — so the byte-level details that
 * have broken before (lost line breaks, corrupted characters, a clear
 * sequence that only cleared one line) are unit-testable directly, without
 * a real terminal.
 */
export function buildInjectionPayload(text: string, clearInputSequence = ''): string {
	return `${clearInputSequence}${BRACKETED_PASTE_START}${text}${BRACKETED_PASTE_END}`;
}
