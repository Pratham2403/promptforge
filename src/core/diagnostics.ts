import type { PromptSection, Range } from './models';

export interface MentionDiagnostic {
	readonly range: Range;
	readonly message: string;
}

/**
 * (E3) Flags mentions whose path doesn't resolve to a real file/folder in the
 * workspace. Still injectable regardless — this only surfaces a warning, it
 * never blocks anything (the user may know better than the index, e.g. a
 * path that will exist by the time the AI tool acts on it).
 *
 * Pure — `pathExists` is injected so this stays vscode-free and unit-testable;
 * the provider layer supplies a real workspace-index-backed predicate.
 */
export function findUnresolvedMentions(
	sections: readonly PromptSection[],
	pathExists: (relativePath: string) => boolean,
): MentionDiagnostic[] {
	const diagnostics: MentionDiagnostic[] = [];
	for (const section of sections) {
		for (const mention of section.mentions) {
			if (!pathExists(mention.relativePath)) {
				diagnostics.push({
					range: mention.range,
					message: `"${mention.relativePath}" was not found in the workspace.`,
				});
			}
		}
	}
	return diagnostics;
}
