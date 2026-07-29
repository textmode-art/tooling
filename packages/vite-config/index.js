import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { defineConfig } from 'vite';

const TEXTMODE_PEER = 'textmode.js';

/**
 * Create the standard ESM and UMD build configuration for a textmode.js library.
 *
 * @param {{
 *   globalName: string;
 *   plugins?: import('vite').PluginOption[];
 *   root?: string;
 * }} options
 * @returns {import('vite').UserConfig}
 */
export function defineTextmodeLibrary({ globalName, plugins = [], root = process.cwd() }) {
	const resolvedRoot = path.resolve(root);
	const manifestPath = path.join(resolvedRoot, 'package.json');
	const manifest = readManifest(manifestPath);
	const contract = deriveContract(manifest, resolvedRoot, manifestPath);

	if (typeof globalName !== 'string' || globalName.trim().length === 0) {
		throw new TypeError('@textmode/vite-config: globalName must be a non-empty string.');
	}
	if (!Array.isArray(plugins)) {
		throw new TypeError('@textmode/vite-config: plugins must be an array when provided.');
	}

	const external = contract.externalTextmode ? [TEXTMODE_PEER] : [];
	const globals = contract.externalTextmode ? { [TEXTMODE_PEER]: 'textmode' } : {};

	return defineConfig({
		root: resolvedRoot,
		plugins,
		resolve: {
			alias: {
				[contract.packageName]: contract.entry,
			},
		},
		server: {
			open: '/examples/index.html',
		},
		define: {
			__TEXTMODE_VERSION__: JSON.stringify(contract.version),
			IS_MINIFIED: 'true',
		},
		build: {
			emptyOutDir: true,
			lib: {
				entry: contract.entry,
			},
			minify: 'terser',
			terserOptions: {
				ecma: 2020,
				compress: {
					drop_debugger: true,
					passes: 2,
				},
				mangle: {
					properties: {
						regex: /^_/,
						keep_quoted: true,
					},
				},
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
						entryFileNames: contract.esmFileName,
					},
					{
						format: 'umd',
						name: globalName,
						entryFileNames: contract.umdFileName,
						globals,
					},
				],
			},
		},
	});
}

function readManifest(manifestPath) {
	if (!existsSync(manifestPath)) {
		throw new Error(`@textmode/vite-config: package.json not found at ${manifestPath}.`);
	}

	try {
		return JSON.parse(readFileSync(manifestPath, 'utf8'));
	} catch (error) {
		throw new Error(`@textmode/vite-config: could not parse ${manifestPath}.`, { cause: error });
	}
}

function deriveContract(manifest, root, manifestPath) {
	const packageName = requireNonEmptyString(manifest.name, 'package.json#name', manifestPath);
	const version = requireNonEmptyString(manifest.version, 'package.json#version', manifestPath);
	const outputStem = packageName.endsWith('.js') ? packageName.slice(0, -3) : packageName;
	const entry = path.join(root, 'src', 'index.ts');
	const esmFileName = `${outputStem}.esm.js`;
	const umdFileName = `${outputStem}.umd.js`;
	const expectedEsm = `./dist/${esmFileName}`;
	const expectedUmd = `./dist/${umdFileName}`;

	if (!existsSync(entry)) {
		throw new Error(`@textmode/vite-config: expected library entry ${entry}.`);
	}

	assertManifestField(manifest.main, expectedUmd, 'package.json#main', manifestPath);
	assertManifestField(manifest.module, expectedEsm, 'package.json#module', manifestPath);

	const rootExport = manifest.exports?.['.'];
	if (!rootExport || typeof rootExport !== 'object' || Array.isArray(rootExport)) {
		throw new Error(
			`@textmode/vite-config: package.json#exports["."] in ${manifestPath} must declare import and require outputs.`
		);
	}
	assertManifestField(rootExport.import, expectedEsm, 'package.json#exports["."].import', manifestPath);
	assertManifestField(rootExport.require, expectedUmd, 'package.json#exports["."].require', manifestPath);

	return {
		entry,
		esmFileName,
		externalTextmode: Object.hasOwn(manifest.peerDependencies ?? {}, TEXTMODE_PEER),
		packageName,
		umdFileName,
		version,
	};
}

function requireNonEmptyString(value, field, manifestPath) {
	if (typeof value !== 'string' || value.trim().length === 0) {
		throw new Error(`@textmode/vite-config: ${field} in ${manifestPath} must be a non-empty string.`);
	}
	return value;
}

function assertManifestField(actual, expected, field, manifestPath) {
	if (actual !== expected) {
		throw new Error(
			`@textmode/vite-config: ${field} in ${manifestPath} must be "${expected}", received ${JSON.stringify(actual)}.`
		);
	}
}
