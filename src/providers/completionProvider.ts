import * as vscode from 'vscode';
import { isPromptDocument } from '../util/promptDocument';
import type { FileIndex, IndexedEntry } from '../util/fileIndex';
import { fuzzyScore } from '../util/fuzzy';

/** `#` is deliberately NOT a trigger — it's now the section-heading sigil (FR-6). */
export const MENTION_TRIGGER_CHARACTER = '@';

function findMentionToken(document: vscode.TextDocument, position: vscode.Position): { range: vscode.Range; query: string } | undefined {
	const beforeCursor = document.lineAt(position.line).text.slice(0, position.character);
	const atIndex = beforeCursor.lastIndexOf('@');
	if (atIndex === -1) {
		return undefined;
	}

	const query = beforeCursor.slice(atIndex + 1);
	if (/\s/.test(query)) {
		// The '@' token was already closed out by whitespace; cursor has moved on.
		return undefined;
	}

	// Range starts *after* the '@' (not at it): the '@' stays in the document
	// as typed, only the query fragment gets replaced. Critical detail — if the
	// range included the '@' while label/insertText didn't start with one, VS
	// Code's own client-side filter (which compares the *replaced* text against
	// the item's label) would mismatch and silently discard every item.
	return { range: new vscode.Range(new vscode.Position(position.line, atIndex + 1), position), query };
}

/**
 * Live `@` mention autocomplete (FR-5/7), fuzzy-filtered against the cached
 * workspace index. Always inserts the index's on-disk-cased relative path
 * (E9) rather than whatever casing the user typed.
 */
export class MentionCompletionProvider implements vscode.CompletionItemProvider {
	constructor(
		private readonly fileIndex: FileIndex,
		private readonly getMaxResults: () => number,
	) {}

	async provideCompletionItems(
		document: vscode.TextDocument,
		position: vscode.Position,
		cancellationToken: vscode.CancellationToken,
	): Promise<vscode.CompletionItem[]> {
		if (!isPromptDocument(document)) {
			return [];
		}

		const token = findMentionToken(document, position);
		if (!token) {
			return [];
		}

		// Waits out the first index build so typing "@" before it finishes
		// doesn't return an empty list; a no-op after the first build settles.
		await this.fileIndex.waitUntilReady();
		if (cancellationToken.isCancellationRequested) {
			return [];
		}

		// A newer keystroke supersedes this request and cancels the token (VS
		// Code's own mechanism for this) — bail out of the scan rather than
		// finish scoring/sorting an index whose result is about to be discarded.
		const scored: { entry: IndexedEntry; score: number }[] = [];
		for (const entry of this.fileIndex.getAll()) {
			if (cancellationToken.isCancellationRequested) {
				return [];
			}
			const score = fuzzyScore(entry.relativePath, token.query);
			if (score !== undefined) {
				scored.push({ entry, score });
			}
		}
		scored.sort((a, b) => b.score - a.score || a.entry.relativePath.length - b.entry.relativePath.length);

		const maxResults = this.getMaxResults();
		return scored.slice(0, maxResults).map(({ entry }, index) => {
			const kind = entry.kind === 'folder' ? vscode.CompletionItemKind.Folder : vscode.CompletionItemKind.File;
			const item = new vscode.CompletionItem(entry.relativePath, kind);
			item.insertText = entry.kind === 'folder' ? `${entry.relativePath}/` : entry.relativePath;
			item.range = token.range;
			item.detail = entry.kind === 'folder' ? 'Folder' : 'File';
			// Preserve our fuzzy ranking — don't let the editor re-sort alphabetically.
			item.sortText = String(index).padStart(6, '0');
			return item;
		});
	}
}
