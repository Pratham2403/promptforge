import type { TargetDescriptor } from '../core/models';
import type { DetectionContext } from '../detection/terminalDetector';

/** Base capability every Target has (SRS §6.3 — Interface Segregation). */
export interface IAdapter {
	readonly descriptor: TargetDescriptor;
	isAvailable(ctx: DetectionContext): boolean;
}

/** Terminal-injected targets (Claude Code, Codex CLI). */
export interface ITerminalAdapter extends IAdapter {
	inject(text: string): Promise<void>;
}

/** Chat-panel targets (Copilot Chat, Antigravity, Codex chat) — v2, interface only, no v1 implementations (YAGNI). */
export interface IChatAdapter extends IAdapter {
	injectToChat(text: string): Promise<void>;
}

export function isTerminalAdapter(adapter: IAdapter): adapter is ITerminalAdapter {
	return typeof (adapter as Partial<ITerminalAdapter>).inject === 'function';
}
