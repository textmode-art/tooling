import { readFile } from 'node:fs/promises';

import { buildIdentifierMapping, findGLSLDeclaredSymbols, IdentifierObfuscator } from './identifiers.js';
import { IncludeGraph } from './include-graph.js';
import { resolveShaderIncludes } from './include-resolver.js';
import { buildShaderModule } from './module-builder.js';
import { isBareShaderRequest, isInsideAnyDirectory, normalizePath, resolveConfiguredRoots } from './paths.js';
import { builtInPreservedSymbols } from './preserved-symbols.js';
import { indexShaderRoots } from './scanner.js';
import { rewriteHostIdentifiers } from './host-rewriter.js';

const hostFilePattern = /\.(?:ts|tsx|js|jsx)$/;

/** @returns {string[]} */
function requireStringArray(value, field, allowEmpty = false) {
	if (!Array.isArray(value) || (!allowEmpty && value.length === 0)) {
		throw new TypeError(`@textmode/vite-plugin-glsl: ${field} must be a non-empty array.`);
	}
	for (const entry of value) {
		if (typeof entry !== 'string' || entry.trim().length === 0) {
			throw new TypeError(`@textmode/vite-plugin-glsl: ${field} entries must be non-empty strings.`);
		}
	}
	return [...value];
}

/**
 * Create the shared textmode GLSL Vite plugin.
 *
 * @param {import('../index.d.ts').TextmodeGlslOptions} options
 * @returns {import('vite').Plugin}
 */
export function textmodeGlsl(options) {
	if (!options || typeof options !== 'object' || Array.isArray(options)) {
		throw new TypeError('@textmode/vite-plugin-glsl: options must be an object.');
	}

	const shaderRootOptions = requireStringArray(options.shaderRoots, 'shaderRoots');
	const includeRootOptions =
		options.includeRoots === undefined
			? shaderRootOptions
			: requireStringArray(options.includeRoots, 'includeRoots');
	const publicSymbols =
		options.publicSymbols === undefined ? [] : requireStringArray(options.publicSymbols, 'publicSymbols', true);
	let hostRootOptions = null;
	if (options.hostIdentifiers !== undefined) {
		if (
			!options.hostIdentifiers ||
			typeof options.hostIdentifiers !== 'object' ||
			Array.isArray(options.hostIdentifiers)
		) {
			throw new TypeError('@textmode/vite-plugin-glsl: hostIdentifiers must be an object.');
		}
		hostRootOptions = requireStringArray(options.hostIdentifiers.sourceRoots, 'hostIdentifiers.sourceRoots');
	}

	const preservedSymbols = [...new Set([...builtInPreservedSymbols, ...publicSymbols])];
	const obfuscator = new IdentifierObfuscator(preservedSymbols);
	const includeGraph = new IncludeGraph();
	/** @type {string[]} */
	let shaderRoots = [];
	/** @type {string[]} */
	let includeRoots = [];
	/** @type {string[]} */
	let hostRoots = [];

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

			const code = await readFile(file, 'utf8');
			includeGraph.clearParent(file);
			const resolved = await resolveShaderIncludes(code, file, includeRoots, (parent, child) =>
				includeGraph.record(parent, child)
			);
			buildIdentifierMapping(resolved.expandedCode, obfuscator);

			const parents = new Set();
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
				includeGraph.clearParent(normalizedId);
				const resolvedIncludes = await resolveShaderIncludes(
					code,
					normalizedId,
					includeRoots,
					(parent, child) => includeGraph.record(parent, child)
				);
				resolvedIncludes.includedFiles.forEach((includePath) => this.addWatchFile(includePath));

				const mapping = buildIdentifierMapping(resolvedIncludes.expandedCode, obfuscator);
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
				const updated = rewriteHostIdentifiers(code, (name) => obfuscator.lookup(name));
				return updated === code ? null : { code: updated, map: null };
			}
			return null;
		},
	};
}
