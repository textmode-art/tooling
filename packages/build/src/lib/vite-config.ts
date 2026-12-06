import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { defineConfig, type PluginOption, type UserConfig } from 'vite';

import { textmodeGlsl, type TextmodeGlslOptions } from './glsl/plugin.js';

const TEXTMODE_PEER = 'textmode.js';

/**
 * Configuration options accepted by {@link defineTextmodeLibrary}.
 */
export interface TextmodeLibraryOptions {
	/** Global variable name exposed by the UMD bundle. */
	globalName: string;
	/** Additional Vite plugins to compose into the build. */
	plugins?: PluginOption[];
	/** Enable the shared GLSL shader plugin (`true` uses default `['src']` roots, or pass {@link TextmodeGlslOptions}). */
	glsl?: boolean | TextmodeGlslOptions;
	/** Package root directory containing `package.json`. Defaults to `process.cwd()`. */
	root?: string;
	/** Dev server path opened on startup, or `false` to disable. Defaults to `'/examples/index.html'`. */
	open?: string | boolean;
	/** Whether Terser mangles unquoted underscore-prefixed properties. Defaults to `true`. */
	manglePrivateProperties?: boolean;
	/** Additional external module specifiers beyond `textmode.js`. */
	external?: string[];
	/** Additional UMD global mappings merged with the default `textmode.js` mapping. */
	globals?: Record<string, string>;
}

interface LibraryManifest {
	name?: unknown;
	version?: unknown;
	main?: unknown;
	module?: unknown;
	exports?: Record<string, unknown>;
	peerDependencies?: Record<string, string>;
}

interface LibraryBuildLayout {
	entryPath: string;
	esmFileName: string;
	hasTextmodePeer: boolean;
	packageName: string;
	umdFileName: string;
	version: string;
}

/**
 * Create the standard ESM and UMD Vite build configuration for a `textmode.js` library.
 *
 * @param options - Library build configuration options.
 * @returns Vite configuration object.
 * @throws {Error} If the library entry or package manifest cannot be loaded or the manifest does not match the output layout.
 * @throws {TypeError} If the global name or plugin list is invalid.
 * @example
 * ```ts
 * import { defineTextmodeLibrary } from '@textmode/build';
 *
 * export default defineTextmodeLibrary({
 * 	globalName: 'TextmodeLibrary',
 * });
 * ```
 */
export function defineTextmodeLibrary(options: TextmodeLibraryOptions): UserConfig {
	const {
		globalName,
		plugins = [],
		glsl = false,
		root = process.cwd(),
		open = '/examples/index.html',
		manglePrivateProperties = true,
		external: extraExternal = [],
		globals: extraGlobals = {},
	} = options;
	const resolvedRoot = path.resolve(root);
	const manifestPath = path.join(resolvedRoot, 'package.json');
	const manifest = readManifest(manifestPath);
	const layout = resolveLibraryBuildLayout(manifest, resolvedRoot, manifestPath);

	if (typeof globalName !== 'string' || globalName.trim().length === 0) {
		throw new TypeError('@textmode/build: globalName must be a non-empty string.');
	}
	if (!Array.isArray(plugins)) {
		throw new TypeError('@textmode/build: plugins must be an array when provided.');
	}

	let resolvedPlugins: PluginOption[] = plugins;
	if (glsl === true) {
		resolvedPlugins = [textmodeGlsl(), ...plugins];
	} else if (glsl !== false) {
		if (!glsl || typeof glsl !== 'object' || Array.isArray(glsl)) {
			throw new TypeError('@textmode/build: glsl must be a boolean or options object when provided.');
		}
		resolvedPlugins = [textmodeGlsl(glsl), ...plugins];
	}

	const external = [...new Set([...(layout.hasTextmodePeer ? [TEXTMODE_PEER] : []), ...extraExternal])];
	const globals: Record<string, string> = {
		...(layout.hasTextmodePeer ? { [TEXTMODE_PEER]: 'textmode' } : {}),
		...extraGlobals,
	};

	return defineConfig({
		root: resolvedRoot,
		plugins: resolvedPlugins,
		resolve: {
			alias: {
				[layout.packageName]: layout.entryPath,
			},
		},
		server: {
			open,
		},
		define: {
			__TEXTMODE_VERSION__: JSON.stringify(layout.version),
			IS_MINIFIED: 'true',
		},
		build: {
			emptyOutDir: true,
			lib: {
				entry: layout.entryPath,
			},
			minify: 'terser',
			terserOptions: {
				ecma: 2020,
				compress: {
					drop_debugger: true,
					passes: 2,
				},
				...(manglePrivateProperties
					? {
							mangle: {
								properties: {
									regex: /^_/,
									// Quoted properties can be part of the public interface used by consumers.
									keep_quoted: true,
								},
							},
						}
					: {}),
				format: {
					comments: false,
				},
			},
			rolldownOptions: {
				external,
				treeshake: {
					moduleSideEffects: true,
				},
				output: [
					{
						format: 'es',
						entryFileNames: layout.esmFileName,
					},
					{
						format: 'umd',
						name: globalName,
						entryFileNames: layout.umdFileName,
						globals,
					},
				],
			},
		},
	});
}

function readManifest(manifestPath: string): LibraryManifest {
	if (!existsSync(manifestPath)) {
		throw new Error(`@textmode/build: package.json not found at ${manifestPath}.`);
	}

	try {
		return JSON.parse(readFileSync(manifestPath, 'utf8')) as LibraryManifest;
	} catch (error) {
		throw new Error(`@textmode/build: could not parse ${manifestPath}.`, { cause: error });
	}
}

function getBundleFileStem(packageName: string): string {
	const unscoped = packageName.includes('/') ? packageName.slice(packageName.lastIndexOf('/') + 1) : packageName;
	return unscoped.endsWith('.js') ? unscoped.slice(0, -3) : unscoped;
}

function resolveLibraryBuildLayout(manifest: LibraryManifest, root: string, manifestPath: string): LibraryBuildLayout {
	const packageName = requireNonEmptyString(manifest.name, 'package.json#name', manifestPath);
	const version = requireNonEmptyString(manifest.version, 'package.json#version', manifestPath);
	const outputStem = getBundleFileStem(packageName);
	const entryPath = path.join(root, 'src', 'index.ts');
	const esmFileName = `${outputStem}.esm.js`;
	const umdFileName = `${outputStem}.umd.js`;
	const expectedEsm = `./dist/${esmFileName}`;
	const expectedUmd = `./dist/${umdFileName}`;

	if (!existsSync(entryPath)) {
		throw new Error(`@textmode/build: expected library entry ${entryPath}.`);
	}

	assertManifestField(manifest.main, expectedUmd, 'package.json#main', manifestPath);
	assertManifestField(manifest.module, expectedEsm, 'package.json#module', manifestPath);

	const rootExport = manifest.exports?.['.'];
	if (!rootExport || typeof rootExport !== 'object' || Array.isArray(rootExport)) {
		throw new Error(
			`@textmode/build: package.json#exports["."] in ${manifestPath} must declare import and require outputs.`
		);
	}
	const exportRecord = rootExport as Record<string, unknown>;
	assertManifestField(exportRecord.import, expectedEsm, 'package.json#exports["."].import', manifestPath);
	assertManifestField(exportRecord.require, expectedUmd, 'package.json#exports["."].require', manifestPath);

	return {
		entryPath,
		esmFileName,
		hasTextmodePeer: Object.hasOwn(manifest.peerDependencies ?? {}, TEXTMODE_PEER),
		packageName,
		umdFileName,
		version,
	};
}

function requireNonEmptyString(value: unknown, field: string, manifestPath: string): string {
	if (typeof value !== 'string' || value.trim().length === 0) {
		throw new Error(`@textmode/build: ${field} in ${manifestPath} must be a non-empty string.`);
	}
	return value;
}

function assertManifestField(actual: unknown, expected: string, field: string, manifestPath: string): void {
	if (actual !== expected) {
		throw new Error(
			`@textmode/build: ${field} in ${manifestPath} must be "${expected}", received ${JSON.stringify(actual)}.`
		);
	}
}
