import { GlslMinify } from '@mapwhit/glsl-minify';

import { replaceIdentifiers } from './identifiers.js';

export function createShaderMinifier(preservedSymbols: readonly string[]): GlslMinify {
	return new GlslMinify({
		nomangle: [...preservedSymbols],
		preserveDefines: false,
		preserveUniforms: true,
		preserveVariables: false,
		stripVersion: false,
		output: 'object',
		esModule: false,
	});
}

/** Minify a shader segment or keep its mapped source when the minifier fails. */
export async function runShaderMinifier(source: string, id: string, minifier: GlslMinify): Promise<string> {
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

export async function minifyShaderSegment(
	source: string,
	id: string,
	mapping: ReadonlyMap<string, string>,
	preservedSymbols: readonly string[]
): Promise<string> {
	const minifier = createShaderMinifier(preservedSymbols);
	return runShaderMinifier(replaceIdentifiers(source, mapping), id, minifier);
}

export async function minifyShaderSegmentWithMinifier(
	source: string,
	id: string,
	mapping: ReadonlyMap<string, string>,
	minifier: GlslMinify
): Promise<string> {
	return runShaderMinifier(replaceIdentifiers(source, mapping), id, minifier);
}
