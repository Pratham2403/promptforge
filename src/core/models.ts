/**
 * Core domain model (SRS §6.1). Deliberately vscode-free: `core/` may never
 * `import 'vscode'` so parser/resolver logic is unit-testable without an
 * extension host. Position/Range mirror vscode.Position/vscode.Range's shape
 * (0-based line/character) so the provider layer can convert 1:1 with
 * `new vscode.Position(p.line, p.character)`.
 */

/**
 * Represents a 2D position in a text document, using 0-based line and character
 * coordinates. This interface mirrors the shape of vscode.Position to allow for
 * direct mapping between the core domain model and the VS Code API.
 */
export interface Position {
	readonly line: number;
	readonly character: number;
}

/**
 * Represents a 2D rectangular region in a text document, defined by a start
 * and end position. This interface mirrors the shape of vscode.Range, enabling
 * a direct translation between the core domain model and the VS Code API.
 */
export interface Range {
	readonly start: Position;
	readonly end: Position;
}

/** TODO: Extend to support functions, code-lines too */
export type MentionKind = 'file' | 'folder';

/** A file/folder reference inside a section, e.g. "@src/index.ts". */
export interface Mention {
	readonly raw: string;
	readonly relativePath: string;
	readonly kind: MentionKind;
	readonly range: Range;
	/**
	 * Character offsets of `raw` within the *section's* `rawBody` string
	 * (not the whole document). Lets the Resolver splice in the target's
	 * mention syntax at the exact spot without a blind text-replace, which
	 * would risk mangling identical-looking text that happens to sit inside
	 * a code fence elsewhere in the same section.
	 */
	readonly bodyStart: number;
	readonly bodyEnd: number;
}

/** A parsed `#` section of a Prompt Document. The unit of injection. */
export interface PromptSection {
	readonly id: string;
	readonly title: string;
	readonly range: Range;
	readonly headingRange: Range;
	readonly rawBody: string;
	readonly mentions: Mention[];
}

export type MentionSyntax = {
	readonly filePrefix: string;
	readonly folderPrefix: string;
};

/** Describes one injectable AI tool. */
export interface TargetDescriptor {
	readonly id: string;
	readonly displayName: string;
	readonly mentionSyntax: MentionSyntax;
}

/** Result of resolving a section for a specific target. */
export interface ResolvedPrompt {
	readonly targetId: string;
	readonly text: string;
}
