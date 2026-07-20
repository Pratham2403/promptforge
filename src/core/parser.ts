import { fromMarkdown } from 'mdast-util-from-markdown';
import { toString as nodeToString } from 'mdast-util-to-string';
import { visit } from 'unist-util-visit';
import type { Heading, RootContent, Text } from 'mdast';
import type { Mention, MentionKind, Position, PromptSection, Range } from './models';

/**
 * Matches "@path/to/thing". `@` is the only mention trigger — `#` is
 * reserved for section headings, so a stray "#issue-123" in prose is left
 * as plain text rather than being captured (and silently rewritten on
 * injection). Dots/slashes must be followed by another path character so
 * trailing sentence punctuation ("...file.ts.") isn't swallowed into the
 * match.
 */
const MENTION_PATTERN = /@([\w-]+(?:[./][\w-]+)*)/g;

function toPosition(line: number, column: number): Position {
	return { line: line - 1, character: column - 1 };
}

function toRange(position: { start: { line: number; column: number }; end: { line: number; column: number } }): Range {
	return { start: toPosition(position.start.line, position.start.column), end: toPosition(position.end.line, position.end.column) };
}

/** Builds the offset -> {line, character} table once per parse (small files, O(n)). */
function buildLineStarts(text: string): number[] {
	const starts = [0];
	for (let i = 0; i < text.length; i++) {
		if (text[i] === '\n') {
			starts.push(i + 1);
		}
	}
	return starts;
}

function offsetToPosition(lineStarts: number[], offset: number): Position {
	let lo = 0;
	let hi = lineStarts.length - 1;
	while (lo < hi) {
		const mid = (lo + hi + 1) >> 1;
		if (lineStarts[mid] <= offset) {
			lo = mid;
		} else {
			hi = mid - 1;
		}
	}
	return { line: lo, character: offset - lineStarts[lo] };
}

/**
 * Best-effort file-vs-folder guess from the path shape alone (core/ has no
 * filesystem access). A trailing extension-looking last segment reads as a
 * file, anything else as a folder. Purely advisory: v1 targets (Claude Code,
 * Codex) use the same prefix for both, so this doesn't affect injection —
 * it only seeds the diagnostics/UX layer that does have workspace access.
 */
function guessKind(relativePath: string): MentionKind {
	const lastSegment = relativePath.slice(relativePath.lastIndexOf('/') + 1);
	const dotIndex = lastSegment.lastIndexOf('.');
	return dotIndex > 0 && dotIndex < lastSegment.length - 1 ? 'file' : 'folder';
}

function extractMentions(nodes: RootContent[], lineStarts: number[], sectionBodyStartOffset: number): Mention[] {
	const mentions: Mention[] = [];
	for (const node of nodes) {
		visit(node, 'text', (textNode: Text) => {
			if (!textNode.position) {
				return;
			}
			const baseOffset = textNode.position.start.offset ?? 0;
			MENTION_PATTERN.lastIndex = 0;
			let match: RegExpExecArray | null;
			while ((match = MENTION_PATTERN.exec(textNode.value)) !== null) {
				const raw = match[0];
				const startOffset = baseOffset + match.index;
				const endOffset = startOffset + raw.length;
				mentions.push({
					raw,
					relativePath: match[1],
					kind: guessKind(match[1]),
					range: {
						start: offsetToPosition(lineStarts, startOffset),
						end: offsetToPosition(lineStarts, endOffset),
					},
					bodyStart: startOffset - sectionBodyStartOffset,
					bodyEnd: endOffset - sectionBodyStartOffset,
				});
			}
		});
	}
	return mentions;
}

function makeSectionId(index: number, title: string): string {
	const slug = title
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 40);
	return `section-${index}${slug ? `-${slug}` : ''}`;
}

/**
 * Splits a Prompt Document's raw text into its `#` sections (FR-2). Pure —
 * no vscode import — so it's unit-testable without an extension host.
 * Uses a Markdown AST rather than regex, so `#` inside fenced code blocks
 * (E1) is never mistaken for a section boundary. Deeper headings (`##`,
 * `###`, ...) are ordinary content within the enclosing section, not
 * additional boundaries — there's no separate "document title" level.
 */
export function parse(text: string): PromptSection[] {
	const tree = fromMarkdown(text);
	const lineStarts = buildLineStarts(text);
	const sections: PromptSection[] = [];

	const headingIndices: number[] = [];
	tree.children.forEach((node, index) => {
		if (node.type === 'heading' && node.depth === 1) {
			headingIndices.push(index);
		}
	});

	headingIndices.forEach((headingIndex, sectionOrdinal) => {
		const heading = tree.children[headingIndex] as Heading;
		const nextHeadingIndex = headingIndices[sectionOrdinal + 1] ?? tree.children.length;
		const bodyNodes = tree.children.slice(headingIndex + 1, nextHeadingIndex);

		const lastNode = bodyNodes.length > 0 ? bodyNodes[bodyNodes.length - 1] : heading;
		if (!heading.position || !lastNode.position) {
			return;
		}

		const bodyStartOffset = heading.position.end.offset ?? 0;
		const bodyEndOffset = bodyNodes.length > 0 ? (lastNode.position.end.offset ?? bodyStartOffset) : bodyStartOffset;

		const title = nodeToString(heading).trim();

		sections.push({
			id: makeSectionId(sectionOrdinal, title),
			title,
			range: toRange({ start: heading.position.start, end: lastNode.position.end }),
			headingRange: toRange(heading.position),
			rawBody: text.slice(bodyStartOffset, bodyEndOffset),
			mentions: extractMentions(bodyNodes, lineStarts, bodyStartOffset),
		});
	});

	return sections;
}
