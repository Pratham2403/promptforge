import * as vscode from 'vscode';

/**
 * Glob for Prompt Documents. Deliberately `.prompts.md`, not VS Code's native
 * `.prompt.md` Prompt Files extension (see SRS §2.4 / E11) — the two file
 * associations never collide.
 */
export const PROMPT_FILE_GLOB = '**/*.prompts.md';

/**
 * Document selector shared by every provider (CodeLens, Completion, ...) so a
 * single place defines "which documents does PromptForge act on."
 */
export const PROMPT_DOCUMENT_SELECTOR: vscode.DocumentSelector = {
	language: 'markdown',
	pattern: PROMPT_FILE_GLOB,
};

/**
 * `*.prompts.md` is contributed as a filenamePattern on the built-in
 * "markdown" language (to get full Markdown syntax highlighting/preview for
 * free), so activation fires for every Markdown file. This filter narrows
 * that down to files PromptForge actually cares about.
 */
export function isPromptDocument(document: vscode.TextDocument): boolean {
	return document.languageId === 'markdown' && document.fileName.endsWith('.prompts.md');
}
