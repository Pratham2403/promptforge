import type { PromptSection, ResolvedPrompt, TargetDescriptor } from './models';

/**
 * Resolves a section for a specific Target (FR-9): every mention is rewritten
 * using the target's mention syntax (kind-aware: file vs folder prefix), and
 * the metadata-free body is reassembled.
 *
 * Mentions are spliced in at their recorded `bodyStart`/`bodyEnd` offsets
 * rather than via a blind string-replace, so identical-looking text sitting
 * inside a code fence elsewhere in the section (never extracted as a mention
 * by the parser) is never touched.
 *
 * (E6) Normalizes CRLF to LF and trims the final result so a stray trailing
 * newline can't pre-submit a half-prompt in the target terminal.
 */
export function resolve(section: PromptSection, descriptor: TargetDescriptor): ResolvedPrompt {
	const sortedMentions = [...section.mentions].sort((a, b) => a.bodyStart - b.bodyStart);

	let text = '';
	let cursor = 0;
	for (const mention of sortedMentions) {
		text += section.rawBody.slice(cursor, mention.bodyStart);
		const prefix = mention.kind === 'folder' ? descriptor.mentionSyntax.folderPrefix : descriptor.mentionSyntax.filePrefix;
		text += `${prefix}${mention.relativePath}`;
		cursor = mention.bodyEnd;
	}
	text += section.rawBody.slice(cursor);

	text = text.replace(/\r\n/g, '\n').trim();

	return { targetId: descriptor.id, text };
}
