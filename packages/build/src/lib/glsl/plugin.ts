import { readFile } from 'node:fs/promises';

import { spglslAngleCompile } from 'spglsl';
import type { Plugin } from 'vite';

import { IncludeGraph } from './include-graph.js';
import { indexShaderRoots, resolveShaderIncludes } from './include-resolver.js';
import { isBareShaderRequest, isInsideAnyDirectory, normalizePath, resolveConfiguredRoots } from './paths.js';

const defaultShaderRoots: readonly string[] = ['src'];

/**
 * Configuration options accepted by {@link textmodeGlsl}.
 */
export interface TextmodeGlslOptions {
	/** Project-relative directories containing shader entry files (`.glsl`, `.vert`, `.frag`). Defaults to `['src']`. */
	shaderRoots?: readonly string[];
	/** Project-relative directories permitted for `#include` resolution. Defaults to `shaderRoots`. */
	includeRoots?: readonly string[];
}

function requireStringArray(value: unknown, field: string): string[] {
	if (!Array.isArray(value) || value.length === 0) {
		throw new TypeError(`@textmode/build: ${field} must be a non-empty array.`);
	}
	for (const entry of value) {
		if (typeof entry !== 'string' || entry.trim().length === 0) {
			throw new TypeError(`@textmode/build: ${field} entries must be non-empty strings.`);
		}
	}
	return [...(value as string[])];
}

async function compileShader(source: string, filePath: string): Promise<string> {
	const compiled = await spglslAngleCompile({
		mainFilePath: filePath,
		mainSourceCode: source,
		compileMode: 'Optimize',
		minify: true,
		mangle: true,
	});
	if (!compiled.valid || !compiled.output) {
		const details = compiled.infoLog.toString({ colors: false }).trim();
		throw new Error(`[GLSL] Shader compilation failed for ${filePath}${details ? `:\n${details}` : '.'}`);
	}

	const validated = await spglslAngleCompile({
		mainFilePath: filePath,
		mainSourceCode: compiled.output,
		compileMode: 'Validate',
		minify: false,
		mangle: false,
	});
	if (!validated.valid) {
		const details = validated.infoLog.toString({ colors: false }).trim();
		throw new Error(`[GLSL] Optimized shader validation failed for ${filePath}${details ? `:\n${details}` : '.'}`);
	}

	return compiled.output;
}

/**
 * Create the shared Vite plugin for loading, composing, validating, and minifying GLSL shaders via `spglsl` (ANGLE).
 *
 * Preserves all uniforms and shader I/O declarations (`in`, `out`, `attribute`, `varying`, and `layout(...)`
 * bindings) while obfuscating internal variables, helper functions, and `#include` chunks.
 *
 * @param options - Optional shader and include root directories.
 * @returns Configured Vite plugin instance.
 * @throws {TypeError} If the options object or a root list has an invalid shape.
 * @example
 * ```ts
 * import { defineTextmodeLibrary, textmodeGlsl } from '@textmode/build';
 *
 * export default defineTextmodeLibrary({
 * 	globalName: 'TextmodeFilters',
 * 	plugins: [
 * 		textmodeGlsl({
 * 			shaderRoots: ['src/shaders'],
 * 		}),
 * 	],
 * });
 * ```
 */
export function textmodeGlsl(options: TextmodeGlslOptions = {}): Plugin {
	if (!options || typeof options !== 'object' || Array.isArray(options)) {
		throw new TypeError('@textmode/build: options must be an object.');
	}

	const shaderRootOptions =
		options.shaderRoots === undefined
			? [...defaultShaderRoots]
			: requireStringArray(options.shaderRoots, 'shaderRoots');
	const includeRootOptions =
		options.includeRoots === undefined
			? shaderRootOptions
			: requireStringArray(options.includeRoots, 'includeRoots');

	const includeGraph = new IncludeGraph();
	let shaderRoots: string[] = [];
	let includeRoots: string[] = [];

	function refreshShaderIncludes(source: string, shaderPath: string) {
		includeGraph.clearParent(shaderPath);
		return resolveShaderIncludes(source, shaderPath, includeRoots, (parent, child) =>
			includeGraph.record(parent, child)
		);
	}

	return {
		name: 'textmode-glsl',
		enforce: 'pre',

		configResolved(config) {
			const projectRoot = normalizePath(config.root);
			shaderRoots = resolveConfiguredRoots(projectRoot, shaderRootOptions, 'shaderRoots');
			includeRoots = resolveConfiguredRoots(projectRoot, includeRootOptions, 'includeRoots');
		},

		async buildStart() {
			await indexShaderRoots(
				[...new Set([...shaderRoots, ...includeRoots])],
				includeRoots,
				includeGraph,
				(file) => this.addWatchFile(file)
			);
		},

		async handleHotUpdate(context) {
			const file = normalizePath(context.file);
			if (!isBareShaderRequest(file) || !isInsideAnyDirectory(file, [...shaderRoots, ...includeRoots])) {
				return undefined;
			}

			const source = await readFile(file, 'utf8');
			await refreshShaderIncludes(source, file);

			// A changed include can affect shaders that reference it through other includes.
			const parents = new Set<string>();
			includeGraph.collectParents(file, parents);
			if (parents.size === 0) {
				return undefined;
			}

			const modules = [...context.modules];
			for (const parent of parents) {
				const parentModule = context.server.moduleGraph.getModuleById(parent);
				if (parentModule && !modules.includes(parentModule)) {
					modules.push(parentModule);
				}
			}
			return modules;
		},

		async transform(code, id) {
			if (id.includes('?')) {
				return null;
			}

			const normalizedId = normalizePath(id);
			const shaderDirectories = [...shaderRoots, ...includeRoots];
			if (!isBareShaderRequest(normalizedId) || !isInsideAnyDirectory(normalizedId, shaderDirectories)) {
				return null;
			}

			const resolvedIncludes = await refreshShaderIncludes(code, normalizedId);
			resolvedIncludes.includedFiles.forEach((includePath) => this.addWatchFile(includePath));

			const output = await compileShader(resolvedIncludes.expandedCode, normalizedId);
			return { code: `export default ${JSON.stringify(output)};`, map: null };
		},
	};
}
