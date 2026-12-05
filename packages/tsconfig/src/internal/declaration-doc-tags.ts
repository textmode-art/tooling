import fs from 'node:fs';
import path from 'node:path';

/**
 * TypeDoc JSDoc tags stripped from emitted declaration files.
 */
export const STRIPPED_DECLARATION_DOC_TAGS: readonly string[] = ['category', 'categoryDescription'];

const DECLARATION_FILE_PATTERN = /\.d\.(?:ts|mts|cts)$/;
const TAG_PATTERN = new RegExp(`^@(?:${STRIPPED_DECLARATION_DOC_TAGS.join('|')})(?=\\s|$)`);
const ANY_TAG_PATTERN = /^@[A-Za-z][A-Za-z0-9_-]*(?=\s|$)/;

/**
 * Result returned after stripping prohibited TypeDoc tags from a source string.
 */
export interface StripDeclarationDocTagsResult {
	/** Updated declaration source text. */
	code: string;
	/** Total number of prohibited tags removed. */
	removedTags: number;
}

/**
 * Result returned after sanitizing all declaration files in a directory.
 */
export interface SanitizeDeclarationDocTagsResult {
	/** Absolute paths of files that were modified on disk. */
	changedFiles: string[];
	/** Total number of prohibited tags removed across all files. */
	removedTags: number;
}

interface ActiveFence {
	character: string;
	length: number;
}

function splitLines(text: string): string[] {
	const lines = text.match(/.*(?:\r\n|\n|\r|$)/g) ?? [];
	return lines.filter((line) => line.length > 0);
}

function docLineBody(line: string): string {
	const match = /^(\s*\*?[ \t]*)(.*?)(\r\n|\n|\r)?$/.exec(line);
	return match ? match[2] : line;
}

function updateFence(line: string, activeFence: ActiveFence | null): ActiveFence | null {
	const match = /^(`{3,}|~{3,})(.*)$/.exec(docLineBody(line).trimStart());
	if (!match) return activeFence;

	const marker = match[1];
	const suffix = match[2];
	if (!activeFence) return { character: marker[0], length: marker.length };
	if (marker[0] === activeFence.character && marker.length >= activeFence.length && suffix.trim().length === 0) {
		return null;
	}
	return activeFence;
}

function categoryTag(line: string): boolean {
	return TAG_PATTERN.test(docLineBody(line).trimStart());
}

function anyTag(line: string): boolean {
	return ANY_TAG_PATTERN.test(docLineBody(line).trimStart());
}

function compactBlankLines(lines: string[]): string[] {
	const compacted: string[] = [];
	let previousWasBlank = false;
	for (const line of lines) {
		const blank = docLineBody(line).trim().length === 0;
		if (blank && previousWasBlank) continue;
		compacted.push(line);
		previousWasBlank = blank;
	}
	return compacted;
}

function stripTagsFromJsDocContent(content: string): { content: string; removedTags: number } {
	const retained: string[] = [];
	let activeFence: ActiveFence | null = null;
	let removingTagContent = false;
	let removedTags = 0;

	for (const line of splitLines(content)) {
		if (!activeFence && categoryTag(line)) {
			removingTagContent = true;
			removedTags += 1;
			continue;
		}

		if (removingTagContent) {
			if (!activeFence && anyTag(line)) {
				removingTagContent = false;
			} else {
				activeFence = updateFence(line, activeFence);
				continue;
			}
		}

		retained.push(line);
		activeFence = updateFence(line, activeFence);
	}

	if (removedTags === 0) return { content, removedTags };
	const normalized = compactBlankLines(retained).join('');
	return {
		content: normalized.replace(/^\s+|\s+$/g, '') === '' ? '' : normalized,
		removedTags,
	};
}

function findCommentEnd(source: string, start: number): number {
	const closingIndex = source.indexOf('*/', start);
	return closingIndex === -1 ? source.length : closingIndex + 2;
}

function findLineEnd(source: string, start: number): number {
	const lineBreak = source.slice(start).search(/[\r\n]/);
	return lineBreak === -1 ? source.length : start + lineBreak;
}

function skipQuotedText(source: string, start: number, quote: string): number {
	let index = start + 1;
	while (index < source.length) {
		if (source[index] === '\\') {
			index += 2;
			continue;
		}
		index += 1;
		if (source[index - 1] === quote) break;
	}
	return index;
}

function transformJsDocComments(source: string, transform: (comment: string) => string): string {
	let output = '';
	let index = 0;

	while (index < source.length) {
		const character = source[index];
		if (character === '"' || character === "'" || character === '`') {
			const end = skipQuotedText(source, index, character);
			output += source.slice(index, end);
			index = end;
			continue;
		}
		if (source.startsWith('//', index)) {
			const end = findLineEnd(source, index + 2);
			output += source.slice(index, end);
			index = end;
			continue;
		}
		if (source.startsWith('/*', index)) {
			const end = findCommentEnd(source, index + 2);
			const comment = source.slice(index, end);
			output += source.startsWith('/**', index) ? transform(comment) : comment;
			index = end;
			continue;
		}
		output += character;
		index += 1;
	}

	return output;
}

function declarationFiles(directory: string, files: string[] = []): string[] {
	if (!fs.existsSync(directory)) return files;
	for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
		if (entry.isSymbolicLink()) continue;
		const filePath = path.join(directory, entry.name);
		if (entry.isDirectory()) {
			declarationFiles(filePath, files);
		} else if (entry.isFile() && DECLARATION_FILE_PATTERN.test(entry.name)) {
			files.push(filePath);
		}
	}
	return files.sort();
}

/**
 * Strip TypeDoc category tags (`@category` and `@categoryDescription`) from JSDoc blocks in declaration source text.
 *
 * @param source - Declaration file source text.
 * @returns The transformed source text and the count of removed tags.
 */
export function stripDeclarationDocTags(source: string): StripDeclarationDocTagsResult {
	let removedTags = 0;
	const code = transformJsDocComments(source, (comment) => {
		const { content, removedTags: removed } = stripTagsFromJsDocContent(comment.slice(3, -2));
		removedTags += removed;
		return content === '' ? '' : `/**${content}*/`;
	});
	return { code, removedTags };
}

/**
 * Find prohibited TypeDoc category tags remaining in declaration JSDoc comments.
 *
 * @param source - Declaration file source text.
 * @returns List of discovered tag names (such as `@category`).
 */
export function findDeclarationDocTags(source: string): string[] {
	const found: string[] = [];
	transformJsDocComments(source, (comment) => {
		let activeFence: ActiveFence | null = null;
		for (const line of splitLines(comment.slice(3, -2))) {
			if (!activeFence && categoryTag(line)) {
				found.push(docLineBody(line).trimStart().split(/\s/, 1)[0]);
			}
			activeFence = updateFence(line, activeFence);
		}
		return comment;
	});
	return found;
}

/**
 * Recursively sanitize emitted `.d.ts`, `.d.mts`, and `.d.cts` files under a directory.
 *
 * @param directory - Directory containing emitted declaration files.
 * @returns The modified file paths and total count of removed tags.
 * @throws {Error} When prohibited tags remain after sanitization.
 */
export function sanitizeDeclarationDocTags(directory: string): SanitizeDeclarationDocTagsResult {
	const changedFiles: string[] = [];
	let removedTags = 0;

	for (const filePath of declarationFiles(directory)) {
		const source = fs.readFileSync(filePath, 'utf8');
		const result = stripDeclarationDocTags(source);
		removedTags += result.removedTags;
		if (result.code !== source) {
			fs.writeFileSync(filePath, result.code);
			changedFiles.push(filePath);
		}
	}

	const remaining = declarationFiles(directory).flatMap((filePath) => {
		const tags = findDeclarationDocTags(fs.readFileSync(filePath, 'utf8'));
		return tags.length === 0 ? [] : [{ filePath, tags }];
	});
	if (remaining.length > 0) {
		const details = remaining.map(({ filePath, tags }) => `${filePath}: ${tags.join(', ')}`).join('\n');
		throw new Error(`TypeDoc category tags remain in emitted declarations:\n${details}`);
	}

	return { changedFiles, removedTags };
}
