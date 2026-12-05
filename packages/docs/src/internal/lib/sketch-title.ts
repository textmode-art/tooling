export type SketchTitleCheck =
	{ kind: 'missing' } | { kind: 'mismatch'; actual: string } | { kind: 'valid'; actual: string };

/**
 * Check the `@title` tag in a leading sketch JSDoc header against an optional manifest title.
 */
export function checkSketchTitle(content: string, title?: string): SketchTitleCheck {
	const header = content.match(/^\s*\/\*\*([\s\S]*?)\*\//)?.[1];
	const actual = header?.match(/@title\s+([^\r\n*]+)/)?.[1]?.trim();
	if (!actual) return { kind: 'missing' };
	if (title !== undefined && actual !== title) return { kind: 'mismatch', actual };
	return { kind: 'valid', actual };
}
