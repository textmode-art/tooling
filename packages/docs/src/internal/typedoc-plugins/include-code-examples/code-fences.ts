export const EXAMPLE_CODE_FENCE_PATTERN = /```([^\n]*)\n([\s\S]*?)```/g;

export const SUPPORTED_INCLUDED_EXAMPLE_LANGUAGES = new Set(['js', 'jsx', 'ts', 'tsx', 'javascript', 'typescript']);

export function getFenceLanguage(infoString: string): string {
	return infoString.trim().split(/\s+/, 1)[0]?.toLowerCase() ?? '';
}

export function isSupportedExampleLanguage(language: string): boolean {
	return SUPPORTED_INCLUDED_EXAMPLE_LANGUAGES.has(language);
}

export function normalizeIncludedExampleFenceInfo(infoString: string): string {
	const trimmedInfoString = infoString.trim();
	if (!trimmedInfoString) {
		return infoString;
	}

	const parts = trimmedInfoString.split(/\s+/);
	if (parts[0].toLowerCase() === 'js') {
		parts[0] = 'javascript';
	}

	return parts.join(' ');
}

export function ensureTrailingNewline(code: string): string {
	return code.endsWith('\n') ? code : `${code}\n`;
}
