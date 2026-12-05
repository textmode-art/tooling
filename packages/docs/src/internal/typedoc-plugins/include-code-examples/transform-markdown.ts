import {
	ensureTrailingNewline,
	EXAMPLE_CODE_FENCE_PATTERN,
	getFenceLanguage,
	isSupportedExampleLanguage,
	normalizeIncludedExampleFenceInfo,
} from './code-fences.js';
import { stripLeadingExampleMetadataDocblock } from './example-metadata.js';

export function transformExampleCodeBlocks(markdown: string): string {
	return markdown.replace(EXAMPLE_CODE_FENCE_PATTERN, (fullMatch, infoString: string, code: string) => {
		const language = getFenceLanguage(infoString);
		if (!isSupportedExampleLanguage(language)) {
			return fullMatch;
		}

		const strippedCode = stripLeadingExampleMetadataDocblock(code);
		if (strippedCode === code) {
			return fullMatch;
		}

		const normalizedInfoString = normalizeIncludedExampleFenceInfo(infoString);
		return `\`\`\`${normalizedInfoString}\n${ensureTrailingNewline(strippedCode)}\`\`\``;
	});
}
