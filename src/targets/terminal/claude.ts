import type { TargetDescriptor } from '../../core/models';
import type { DetectionContext } from '../../detection/terminalDetector';
import { findMatchingTerminals } from '../../detection/terminalDetector';
import type { ITerminalAdapter } from '../IAdapter';
import { injectIntoTerminal, resolveTargetTerminal } from './inject';
import type { ConfigService } from '../../services/config';
import type { NotificationService } from '../../services/notify';

export const DEFAULT_NAME_PATTERNS = ['claude', '✳'];

/**
 * Ctrl+C — Claude Code's documented "clear prompt" binding when idle
 * (https://code.claude.com/docs/en/interactive-mode: "the first press
 * clears the prompt input"). Sent before every injection so a repeat click
 * replaces rather than appends. Accepted, user-confirmed trade-off: if
 * Claude is actively generating instead of idle, the same keystroke
 * interrupts it instead of clearing — there's no way for the extension to
 * distinguish those states from outside the process.
 */
const CLEAR_INPUT_SEQUENCE = '\x03';

export class ClaudeCodeAdapter implements ITerminalAdapter {
	readonly descriptor: TargetDescriptor = {
		id: 'claude-code',
		displayName: 'Claude',
		mentionSyntax: { filePrefix: '@', folderPrefix: '@' },
	};

	constructor(
		private readonly config: ConfigService,
		private readonly notify: NotificationService,
	) {}

	isAvailable(ctx: DetectionContext): boolean {
		const cfg = this.config.getTargetConfig(this.descriptor.id, DEFAULT_NAME_PATTERNS);
		return cfg.enabled && findMatchingTerminals(ctx, cfg.terminalNamePatterns).length > 0;
	}

	async inject(text: string): Promise<void> {
		const cfg = this.config.getTargetConfig(this.descriptor.id, DEFAULT_NAME_PATTERNS);
		const target = await resolveTargetTerminal(this.descriptor.displayName, cfg.terminalNamePatterns, this.notify);
		if (!target) {
			return;
		}
		await injectIntoTerminal(target, text, this.config.getRevealTerminalOnInjection(), CLEAR_INPUT_SEQUENCE);
	}
}
