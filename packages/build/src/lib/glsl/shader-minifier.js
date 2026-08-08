import { GlslMinify } from '@mapwhit/glsl-minify';

import { replaceIdentifiers } from './identifiers.js';

export function createShaderMinifier(preservedSymbols) {
	return new GlslMinify({
		nomangle: preservedSymbols,
		preserveDefines: false,
		preserveUniforms: true,
		preserveVariables: false,
		stripVersion: false,
		output: 'object',
		esModule: false,
	});
}

export async function runShaderMinifier(source, id, minifier) {
	if (!source.trim()) {
		return '';
	}

	try {
		const result = await minifier.execute(source);
		return typeof result?.sourceCode === 'string' ? result.sourceCode : source;
	} catch (error) {
		console.error('[GLSL] Minify failed for', id, error);
		return source;
	}
}

export async function minifyShaderSegment(source, id, mapping, preservedSymbols) {
	const minifier = createShaderMinifier(preservedSymbols);
	return runShaderMinifier(replaceIdentifiers(source, mapping), id, minifier);
}

export async function minifyShaderSegmentWithMinifier(source, id, mapping, minifier) {
	return runShaderMinifier(replaceIdentifiers(source, mapping), id, minifier);
}
