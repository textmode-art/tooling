import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';

const shaderFilePattern = /\.(?:glsl|vert|frag)$/;

export function normalizePath(id: string): string {
	return id.split('?')[0].replace(/\\/g, '/').replace(/^\0/, '');
}

export function isBareShaderRequest(id: string): boolean {
	return !id.includes('?') && shaderFilePattern.test(normalizePath(id));
}

export function isInsideDirectory(file: string, directory: string): boolean {
	const relativePath = relative(directory, file);
	return (
		relativePath === '' ||
		(relativePath !== '..' &&
			!relativePath.startsWith(`..${sep}`) &&
			!relativePath.startsWith('../') &&
			!isAbsolute(relativePath))
	);
}

export function isInsideAnyDirectory(file: string, directories: readonly string[]): boolean {
	return directories.some((directory) => isInsideDirectory(file, directory));
}

export function resolveConfiguredRoots(projectRoot: string, values: readonly string[], field: string): string[] {
	return values.map((value) => {
		if (typeof value !== 'string' || value.trim().length === 0) {
			throw new TypeError(`@textmode/build: ${field} entries must be non-empty strings.`);
		}
		if (isAbsolute(value)) {
			throw new Error(`@textmode/build: ${field} entries must be relative to the Vite root.`);
		}

		const resolved = resolve(projectRoot, value);
		if (!isInsideDirectory(resolved, projectRoot)) {
			throw new Error(`@textmode/build: ${field} entry "${value}" resolves outside the Vite root.`);
		}
		return resolved;
	});
}

export function toModuleSpecifier(fromFile: string, targetFile: string): string {
	let specifier = normalizePath(relative(dirname(fromFile), targetFile));
	if (!specifier.startsWith('.')) {
		specifier = `./${specifier}`;
	}
	return specifier;
}
