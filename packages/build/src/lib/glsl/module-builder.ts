import type { ResolvedShaderIncludes } from './include-resolver.js';
import { toModuleSpecifier } from './paths.js';
import { createShaderMinifier, minifyShaderSegment, minifyShaderSegmentWithMinifier } from './shader-minifier.js';

export async function buildShaderModule(
	resolvedIncludes: ResolvedShaderIncludes,
	id: string,
	mapping: ReadonlyMap<string, string>,
	preservedSymbols: readonly string[]
): Promise<string> {
	const hasIncludes = resolvedIncludes.segments.some((segment) => segment.type === 'include');
	if (!hasIncludes) {
		const output = await minifyShaderSegment(resolvedIncludes.expandedCode, id, mapping, preservedSymbols);
		return `export default ${JSON.stringify(output)};`;
	}

	const composedMinifier = createShaderMinifier(preservedSymbols);
	const imports: string[] = [];
	const expressionParts: string[] = [];
	const importNames = new Map<string, string>();

	for (const segment of resolvedIncludes.segments) {
		if (segment.type === 'code') {
			const output = await minifyShaderSegmentWithMinifier(segment.code, id, mapping, composedMinifier);
			if (output) {
				expressionParts.push(JSON.stringify(output));
			}
			continue;
		}

		let importName = importNames.get(segment.path);
		if (!importName) {
			importName = `__tmGlslChunk${importNames.size}`;
			importNames.set(segment.path, importName);
			imports.push(`import ${importName} from ${JSON.stringify(toModuleSpecifier(id, segment.path))};`);
			expressionParts.push(JSON.stringify('\n'), importName, JSON.stringify('\n'));
		}
	}

	const expression = expressionParts.length > 0 ? expressionParts.join(' + ') : JSON.stringify('');
	return `${imports.join('\n')}\nexport default ${expression};`;
}
