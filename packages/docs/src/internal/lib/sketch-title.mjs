/** Check the title in the leading sketch header against an optional manifest title. */
export function checkSketchTitle(content, title) {
	const header = content.match(/^\s*\/\*\*([\s\S]*?)\*\//)?.[1];
	const actual = header?.match(/@title\s+([^\r\n*]+)/)?.[1].trim();
	if (!actual) return { kind: 'missing' };
	if (title !== undefined && actual !== title) return { kind: 'mismatch', actual };
	return { kind: 'valid', actual };
}
