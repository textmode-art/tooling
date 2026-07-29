import { dirname, isAbsolute, relative, resolve } from 'node:path';

const shaderFilePattern = /\.(?:glsl|vert|frag)$/;

export function normalizePath(id) {
	return id.split('?')[0].replace(/\\/g, '/').replace(/^\0/, '');
}

export function isBareShaderRequest(id) {
	return !id.includes('?') && shaderFilePattern.test(normalizePath(id));
}

export function isInsideDirectory(file, directory) {
	const relativePath = relative(directory, file);
	return relativePath === '' || (!relativePath.startsWith('..') && !isAbsolute(relativePath));
}

export function isInsideAnyDirectory(file, directories) {
	return directories.some((directory) => isInsideDirectory(file, directory));
}

export function resolveConfiguredRoots(projectRoot, values, field) {
	return values.map((value) => {
		if (typeof value !== 'string' || value.trim().length === 0) {
			throw new TypeError(`@textmode/vite-plugin-glsl: ${field} entries must be non-empty strings.`);
		}
		if (isAbsolute(value)) {
			throw new Error(`@textmode/vite-plugin-glsl: ${field} entries must be relative to the Vite root.`);
		}

		const resolved = resolve(projectRoot, value);
		if (!isInsideDirectory(resolved, projectRoot)) {
			throw new Error(`@textmode/vite-plugin-glsl: ${field} entry "${value}" resolves outside the Vite root.`);
		}
		return resolved;
	});
}

export function toModuleSpecifier(fromFile, targetFile) {
	let specifier = normalizePath(relative(dirname(fromFile), targetFile));
	if (!specifier.startsWith('.')) {
		specifier = `./${specifier}`;
	}
	return specifier;
}
