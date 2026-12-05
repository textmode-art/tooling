import { readFile } from 'node:fs/promises';

import type { Plugin } from 'vite';

import { rewriteHostShaderIdentifiers } from './rewrite-host-shader-identifiers.js';
import { buildIdentifierMapping, findGLSLDeclaredSymbols, IdentifierObfuscator } from './identifiers.js';
import { IncludeGraph } from './include-graph.js';
import { resolveShaderIncludes } from './include-resolver.js';
import { buildShaderModule } from './module-builder.js';
import { isBareShaderRequest, isInsideAnyDirectory, normalizePath, resolveConfiguredRoots } from './paths.js';
import { builtInPreservedSymbols } from './preserved-symbols.js';
import { indexShaderRoots } from './scanner.js';

const hostFilePattern = /\.(?:ts|tsx|js|jsx)$/;

/**
 * Host source rewriting options for {@link TextmodeGlslOptions}.
 */
export interface TextmodeGlslHostIdentifiersOptions {
	/** Project-relative source directories whose uniform and attribute identifiers are rewritten. */
	sourceRoots: readonly string[];
}

/**
 * Configuration options accepted by {@link textmodeGlsl}.
 */
export interface TextmodeGlslOptions {
	/** Project-relative directories containing shader entry files (`.glsl`, `.vert`, `.frag`). */
	shaderRoots: readonly string[];
	/** Project-relative directories permitted for `#include` resolution. Defaults to `shaderRoots`. */
	includeRoots?: readonly string[];
	/** Public GLSL symbol names preserved from minification and obfuscation. */
	publicSymbols?: readonly string[];
	/** Optional host identifier rewriting configuration. */
	hostIdentifiers?: TextmodeGlslHostIdentifiersOptions;
}

function requireStringArray(value: unknown, field: string, allowEmpty = false): string[] {
	if (!Array.isArray(value) || (!allowEmpty && value.length === 0)) {
		throw new TypeError(`@textmode/build: ${field} must be a non-empty array.`);
	}
	for (const entry of value) {
		if (typeof entry !== 'string' || entry.trim().length === 0) {
			throw new TypeError(`@textmode/build: ${field} entries must be non-empty strings.`);
		}
	}
	return [...(value as string[])];
}

/**
 * Create the shared Vite plugin for loading, composing, minifying, and coordinating GLSL shaders.
 *
 * @param options - Shader roots, include roots, preserved symbols, and optional host rewriting settings.
 * @returns Configured Vite plugin instance.
 * @throws {TypeError} If a root list or symbol option has an invalid shape.
 * @example
 * ```ts
 * import { defineTextmodeLibrary, textmodeGlsl } from '@textmode/build';
 *
 * export default defineTextmodeLibrary({
 * 	globalName: 'TextmodeFilters',
 * 	plugins: [
 * 		textmodeGlsl({
 * 			shaderRoots: ['src/shaders'],
 * 			includeRoots: ['src/shaders'],
 * 		}),
 * 	],
 * });
 * ```
 */
export function textmodeGlsl(options: TextmodeGlslOptions): Plugin {
	if (!options || typeof options !== 'object' || Array.isArray(options)) {
		throw new TypeError('@textmode/build: options must be an object.');
	}

	const shaderRootOptions = requireStringArray(options.shaderRoots, 'shaderRoots');
	const includeRootOptions =
		options.includeRoots === undefined
			? shaderRootOptions
			: requireStringArray(options.includeRoots, 'includeRoots');
	const publicSymbols =
		options.publicSymbols === undefined ? [] : requireStringArray(options.publicSymbols, 'publicSymbols', true);
	let hostRootOptions: string[] | null = null;
	if (options.hostIdentifiers !== undefined) {
		if (
			!options.hostIdentifiers ||
			typeof options.hostIdentifiers !== 'object' ||
			Array.isArray(options.hostIdentifiers)
		) {
			throw new TypeError('@textmode/build: hostIdentifiers must be an object.');
		}
		hostRootOptions = requireStringArray(options.hostIdentifiers.sourceRoots, 'hostIdentifiers.sourceRoots');
	}

	const preservedSymbols = [...new Set([...builtInPreservedSymbols, ...publicSymbols])];
	const obfuscator = new IdentifierObfuscator(preservedSymbols);
	const includeGraph = new IncludeGraph();
	let shaderRoots: string[] = [];
	let includeRoots: string[] = [];
	let hostRoots: string[] = [];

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
			hostRoots = hostRootOptions
				? resolveConfiguredRoots(projectRoot, hostRootOptions, 'hostIdentifiers.sourceRoots')
				: [];
		},

		async buildStart() {
			// Seed one mapping before transforming shaders or their host-side references.
			await indexShaderRoots(
				[...new Set([...shaderRoots, ...includeRoots])],
				includeRoots,
				obfuscator,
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
			const resolvedIncludes = await refreshShaderIncludes(source, file);
			buildIdentifierMapping(resolvedIncludes.expandedCode, obfuscator);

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
			if (isBareShaderRequest(normalizedId) && isInsideAnyDirectory(normalizedId, shaderDirectories)) {
				const resolvedIncludes = await refreshShaderIncludes(code, normalizedId);
				resolvedIncludes.includedFiles.forEach((includePath) => this.addWatchFile(includePath));

				const mapping = buildIdentifierMapping(resolvedIncludes.expandedCode, obfuscator);
				// Preserve declarations shared with other shader segments that are minified separately.
				const isSharedInclude = includeGraph.hasParent(normalizedId);
				const boundarySymbols = isSharedInclude
					? findGLSLDeclaredSymbols(resolvedIncludes.expandedCode)
					: findGLSLDeclaredSymbols(resolvedIncludes.includedCode);
				const segmentPreservedSymbols = [
					...new Set([...preservedSymbols, ...mapping.values(), ...boundarySymbols]),
				];
				const moduleCode = await buildShaderModule(
					resolvedIncludes,
					normalizedId,
					mapping,
					segmentPreservedSymbols
				);
				return { code: moduleCode, map: null };
			}

			if (
				hostRoots.length > 0 &&
				hostFilePattern.test(normalizedId) &&
				isInsideAnyDirectory(normalizedId, hostRoots)
			) {
				const updated = rewriteHostShaderIdentifiers(code, (name) => obfuscator.lookup(name));
				return updated === code ? null : { code: updated, map: null };
			}
			return null;
		},
	};
}
