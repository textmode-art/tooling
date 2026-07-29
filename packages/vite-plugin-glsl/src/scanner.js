import { readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';

import { findGLSLHostIdentifiers } from './identifiers.js';
import { resolveShaderIncludes } from './include-resolver.js';
import { isBareShaderRequest, normalizePath } from './paths.js';

async function collectShaderFiles(directory) {
	const entries = await readdir(directory, { withFileTypes: true });
	/** @type {string[]} */
	const files = [];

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

export async function indexShaderRoots(shaderRoots, includeRoots, obfuscator, includeGraph, addWatchFile) {
	const files = [...new Set((await Promise.all(shaderRoots.map(collectShaderFiles))).flat())].sort();
	const identifiers = new Set();
	includeGraph.clear();

	for (const file of files) {
		const code = await readFile(file, 'utf8');
		findGLSLHostIdentifiers(code).forEach((identifier) => identifiers.add(identifier));
		includeGraph.clearParent(file);
		const resolved = await resolveShaderIncludes(code, file, includeRoots, (parent, child) =>
			includeGraph.record(parent, child)
		);
		addWatchFile(file);
		resolved.includedFiles.forEach(addWatchFile);
	}

	obfuscator.seed([...identifiers]);
	return files;
}
