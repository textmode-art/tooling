import { readFile, readdir } from 'node:fs/promises';
import { dirname, isAbsolute, resolve } from 'node:path';

import type { IncludeGraph } from './include-graph.js';
import { isBareShaderRequest, isInsideAnyDirectory, normalizePath } from './paths.js';

const shaderIncludePattern = /^[ \t]*#include\s+["']([^"']+)["'][ \t]*(?:\/\/[^\n]*)?\r?\n?/gm;
const shaderFileExtensionsPattern = /\.(?:glsl|vert|frag)$/;

export interface ResolvedShaderIncludes {
	expandedCode: string;
	includedFiles: Set<string>;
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
	stack: string[] = [normalizePath(id)],
	seenIncludes: Set<string> = new Set()
): Promise<ResolvedShaderIncludes> {
	const importer = normalizePath(id);
	const includePattern = new RegExp(shaderIncludePattern);
	const expandedParts: string[] = [];
	const includedFiles = new Set<string>();
	let lastIndex = 0;
	let match: RegExpExecArray | null;

	while ((match = includePattern.exec(code))) {
		const codeBeforeInclude = code.slice(lastIndex, match.index);
		if (codeBeforeInclude) {
			expandedParts.push(codeBeforeInclude);
		}

		const includePath = resolveIncludePath(match[1], importer, includeRoots);
		if (stack.includes(includePath)) {
			throw new Error(`[GLSL] Include cycle detected: ${[...stack, includePath].join(' -> ')}`);
		}

		recordInclude(importer, includePath);
		includedFiles.add(includePath);

		if (!seenIncludes.has(includePath)) {
			seenIncludes.add(includePath);

			let includeCode: string;
			try {
				includeCode = await readFile(includePath, 'utf8');
			} catch {
				throw new Error(`[GLSL] Missing include "${match[1]}" in ${importer}.`);
			}

			const resolvedInclude = await resolveShaderIncludes(
				includeCode,
				includePath,
				includeRoots,
				recordInclude,
				[...stack, includePath],
				seenIncludes
			);
			resolvedInclude.includedFiles.forEach((file) => includedFiles.add(file));
			expandedParts.push('\n', resolvedInclude.expandedCode, '\n');
		}

		lastIndex = match.index + match[0].length;
	}

	const codeAfterIncludes = code.slice(lastIndex);
	if (codeAfterIncludes) {
		expandedParts.push(codeAfterIncludes);
	}

	return {
		expandedCode: expandedParts.join(''),
		includedFiles,
	};
}

async function collectShaderFiles(directory: string): Promise<string[]> {
	const entries = await readdir(directory, { withFileTypes: true });
	const files: string[] = [];

	for (const entry of entries.sort((left, right) => left.name.localeCompare(right.name))) {
		const entryPath = resolve(directory, entry.name);
		if (entry.isDirectory()) {
			files.push(...(await collectShaderFiles(entryPath)));
		} else if (entry.isFile() && isBareShaderRequest(entryPath)) {
			files.push(normalizePath(entryPath));
		}
	}
	return files;
}

export async function indexShaderRoots(
	shaderRoots: readonly string[],
	includeRoots: readonly string[],
	includeGraph: IncludeGraph,
	addWatchFile: (file: string) => void
): Promise<string[]> {
	const files = [...new Set((await Promise.all(shaderRoots.map(collectShaderFiles))).flat())].sort();
	includeGraph.clear();

	for (const file of files) {
		const code = await readFile(file, 'utf8');
		includeGraph.clearParent(file);
		const resolved = await resolveShaderIncludes(code, file, includeRoots, (parent, child) =>
			includeGraph.record(parent, child)
		);
		addWatchFile(file);
		resolved.includedFiles.forEach(addWatchFile);
	}

	return files;
}
