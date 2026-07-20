import * as vscode from 'vscode';

const SECTION = 'promptforge';
/** Must match package.json's contributes.configuration default for promptforge.autocomplete.maxResults. */
const DEFAULT_AUTOCOMPLETE_MAX_RESULTS = 24;
/** Upper bound regardless of a workspace-set value — a completion list this large is not usable UI, let alone fast. */
const MAX_AUTOCOMPLETE_MAX_RESULTS = 500;

export interface TargetConfig {
	readonly enabled: boolean;
	readonly terminalNamePatterns: string[];
}

interface RawTargetConfig {
	readonly enabled?: boolean;
	readonly terminalNamePatterns?: string[];
}

/**
 * Facade over `workspace.getConfiguration('promptforge')` (FR-13/14, NFR-7).
 * Always reads live (never cached) so settings changes apply without a
 * reload — adapters call this per `isAvailable`/`inject`, not once at startup.
 */
export class ConfigService {
	getTargetConfig(targetId: string, defaultNamePatterns: readonly string[]): TargetConfig {
		const targets = vscode.workspace.getConfiguration(SECTION).get<Record<string, RawTargetConfig>>('targets', {});
		const entry = targets[targetId];
		return {
			enabled: entry?.enabled ?? true,
			terminalNamePatterns: entry?.terminalNamePatterns ?? [...defaultNamePatterns],
		};
	}

	getAutocompleteMaxResults(): number {
		const raw = vscode.workspace.getConfiguration(SECTION).get<number>('autocomplete.maxResults', DEFAULT_AUTOCOMPLETE_MAX_RESULTS);
		if (!Number.isInteger(raw) || raw < 0) {
			return DEFAULT_AUTOCOMPLETE_MAX_RESULTS;
		}
		return Math.min(raw, MAX_AUTOCOMPLETE_MAX_RESULTS);
	}

	getRevealTerminalOnInjection(): boolean {
		return vscode.workspace.getConfiguration(SECTION).get<boolean>('injection.revealTerminal', true);
	}
}

/** True when a `promptforge.*` setting changed — for callers deciding whether to refresh. */
export function affectsPromptForgeConfig(e: vscode.ConfigurationChangeEvent): boolean {
	return e.affectsConfiguration(SECTION);
}
