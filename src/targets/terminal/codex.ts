import type { TargetDescriptor } from '../../core/models';
import type { DetectionContext } from '../../detection/terminalDetector';
import { findMatchingTerminals } from '../../detection/terminalDetector';
import type { ITerminalAdapter } from '../IAdapter';
import { injectIntoTerminal, resolveTargetTerminal } from './inject';
import type { ConfigService } from '../../services/config';
import type { NotificationService } from '../../services/notify';

export const DEFAULT_NAME_PATTERNS = ['codex'];

export class CodexAdapter implements ITerminalAdapter {
	readonly descriptor: TargetDescriptor = {
		id: 'codex',
		displayName: 'Codex',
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
		await injectIntoTerminal(target, text, this.config.getRevealTerminalOnInjection());
	}
}
