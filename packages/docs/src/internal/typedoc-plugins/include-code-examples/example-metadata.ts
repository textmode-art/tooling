const LEADING_EXAMPLE_METADATA_PATTERN = /^\s*\/\*\*([\s\S]*?)\*\/\s*\n?/;

export function stripLeadingExampleMetadataDocblock(source: string): string {
	const match = source.match(LEADING_EXAMPLE_METADATA_PATTERN);
	if (!match) {
		return source;
	}

	return source.slice(match[0].length).replace(/^\n+/, '');
}

export function stripLeadingExampleMetadata(source: string): string {
	return stripLeadingExampleMetadataDocblock(source);
}

export function extractExampleMetadata(source: string): { metadata: null; code: string } {
	return {
		metadata: null,
		code: stripLeadingExampleMetadataDocblock(source),
	};
}
