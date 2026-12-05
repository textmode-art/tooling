import { readFile } from 'node:fs/promises';
import { dirname, isAbsolute, resolve } from 'node:path';

import { isInsideAnyDirectory, normalizePath } from './paths.js';

const shaderIncludePattern = /^[ \t]*#include\s+["']([^"']+)["'][ \t]*(?:\/\/[^\n]*)?\r?\n?/gm;
const shaderFileExtensionsPattern = /\.(?:glsl|vert|frag)$/;

export type ShaderSegment = { type: 'code'; code: string } | { type: 'include'; path: string };

export interface ResolvedShaderIncludes {
	expandedCode: string;
	includedCode: string;
	includedFiles: Set<string>;
	segments: ShaderSegment[];
}

function resolveIncludePath(specifier: string, importer: string, includeRoots: readonly string[]): string {
	const normalizedSpecifier = specifier.replace(/\\/g, '/');
	const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(normalizedSpecifier);

	if (
		!normalizedSpecifier ||
		isAbsolute(normalizedSpecifier) ||
		hasScheme ||
		normalizedSpecifier.includes('?') ||
		normalizedSpecifier.includes('#')
	) {
		throw new Error(`[GLSL] Invalid include path "${specifier}" in ${importer}. Includes must be relative files.`);
	}
	if (!shaderFileExtensionsPattern.test(normalizedSpecifier)) {
		throw new Error(`[GLSL] Invalid include path "${specifier}" in ${importer}. Expected .glsl, .vert, or .frag.`);
	}

	const resolvedPath = normalizePath(resolve(dirname(importer), normalizedSpecifier));
	if (!isInsideAnyDirectory(resolvedPath, includeRoots)) {
		throw new Error(`[GLSL] Include "${specifier}" in ${importer} resolves outside the configured include roots.`);
	}
	return resolvedPath;
}

export async function resolveShaderIncludes(
	code: string,
	id: string,
	includeRoots: readonly string[],
	recordInclude: (parent: string, child: string) => void,
	stack: string[] = [normalizePath(id)]
): Promise<ResolvedShaderIncludes> {
	const importer = normalizePath(id);
	const includePattern = new RegExp(shaderIncludePattern);
	const segments: ShaderSegment[] = [];
	const expandedParts: string[] = [];
	const includedParts: string[] = [];
	const includedFiles = new Set<string>();
	let lastIndex = 0;
	let match: RegExpExecArray | null;

	while ((match = includePattern.exec(code))) {
		const codeBeforeInclude = code.slice(lastIndex, match.index);
		if (codeBeforeInclude) {
			segments.push({ type: 'code', code: codeBeforeInclude });
			expandedParts.push(codeBeforeInclude);
		}

		const includePath = resolveIncludePath(match[1], importer, includeRoots);
		if (stack.includes(includePath)) {
			throw new Error(`[GLSL] Include cycle detected: ${[...stack, includePath].join(' -> ')}`);
		}

		recordInclude(importer, includePath);
		includedFiles.add(includePath);

		let includeCode: string;
		try {
			includeCode = await readFile(includePath, 'utf8');
		} catch {
			throw new Error(`[GLSL] Missing include "${match[1]}" in ${importer}.`);
		}

		const resolvedInclude = await resolveShaderIncludes(includeCode, includePath, includeRoots, recordInclude, [
			...stack,
			includePath,
		]);
		resolvedInclude.includedFiles.forEach((file) => includedFiles.add(file));
		includedParts.push(resolvedInclude.expandedCode, resolvedInclude.includedCode);
		segments.push({ type: 'include', path: includePath });
		expandedParts.push('\n', resolvedInclude.expandedCode, '\n');
		lastIndex = match.index + match[0].length;
	}

	const codeAfterIncludes = code.slice(lastIndex);
	if (codeAfterIncludes) {
		segments.push({ type: 'code', code: codeAfterIncludes });
		expandedParts.push(codeAfterIncludes);
	}

	return {
		expandedCode: expandedParts.join(''),
		includedCode: includedParts.join('\n'),
		includedFiles,
		segments,
	};
}
