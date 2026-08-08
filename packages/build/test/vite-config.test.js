import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { defineTextmodeLibrary } from '../index.js';

const fixturesRoot = path.resolve(import.meta.dirname, 'fixtures');
const temporaryRoots = [];

afterEach(() => {
	for (const root of temporaryRoots.splice(0)) {
		rmSync(root, { force: true, recursive: true });
	}
});

describe('defineTextmodeLibrary', () => {
	it('derives the core package contract and exact output filenames', () => {
		const root = path.join(fixturesRoot, 'core');
		const config = defineTextmodeLibrary({ globalName: 'textmode', root });
		const outputs = config.build.rolldownOptions.output;

		expect(config.root).toBe(root);
		expect(config.resolve.alias).toEqual({
			'textmode.js': path.join(root, 'src', 'index.ts'),
		});
		expect(config.server.open).toBe('/examples/index.html');
		expect(config.define).toEqual({
			__TEXTMODE_VERSION__: JSON.stringify('9.8.7'),
			IS_MINIFIED: 'true',
		});
		expect(config.build.emptyOutDir).toBe(true);
		expect(config.build.lib.entry).toBe(path.join(root, 'src', 'index.ts'));
		expect(config.build.minify).toBe('terser');
		expect(config.build.rolldownOptions.external).toEqual([]);
		expect(config.build.rolldownOptions.treeshake).toEqual({
			moduleSideEffects: true,
		});
		expect(outputs).toMatchObject([
			{
				entryFileNames: 'textmode.esm.js',
				format: 'es',
			},
			{
				entryFileNames: 'textmode.umd.js',
				format: 'umd',
				globals: {},
				name: 'textmode',
			},
		]);
	});

	it('externalizes the core peer and maps its UMD global for add-ons', () => {
		const root = path.join(fixturesRoot, 'addon');
		const config = defineTextmodeLibrary({ globalName: 'TextmodeFixture', root });
		const [, umdOutput] = config.build.rolldownOptions.output;

		expect(config.build.rolldownOptions.external).toEqual(['textmode.js']);
		expect(umdOutput.globals).toEqual({ 'textmode.js': 'textmode' });
	});

	it('composes consumer plugins without changing their identity', () => {
		const plugin = { name: 'consumer-plugin' };
		const config = defineTextmodeLibrary({
			globalName: 'textmode',
			plugins: [plugin],
			root: path.join(fixturesRoot, 'core'),
		});

		expect(config.plugins).toEqual([plugin]);
		expect(config.plugins[0]).toBe(plugin);
	});

	it('uses the caller working directory as the default root', () => {
		const previousCwd = process.cwd();
		process.chdir(path.join(fixturesRoot, 'core'));
		try {
			expect(defineTextmodeLibrary({ globalName: 'textmode' }).root).toBe(process.cwd());
		} finally {
			process.chdir(previousCwd);
		}
	});

	it.each([
		{
			field: 'main',
			mutate: (manifest) => {
				manifest.main = './dist/wrong.umd.js';
			},
			message: 'package.json#main',
		},
		{
			field: 'module',
			mutate: (manifest) => {
				manifest.module = './dist/wrong.esm.js';
			},
			message: 'package.json#module',
		},
		{
			field: 'exports',
			mutate: (manifest) => {
				manifest.exports['.'].import = './dist/wrong.esm.js';
			},
			message: 'package.json#exports["."].import',
		},
	])('rejects an invalid $field output declaration', ({ message, mutate }) => {
		const root = createTemporaryFixture(mutate);

		expect(() => defineTextmodeLibrary({ globalName: 'Fixture', root })).toThrow(message);
	});

	it('rejects a missing conventional entry file', () => {
		const root = createTemporaryFixture();
		rmSync(path.join(root, 'src', 'index.ts'));

		expect(() => defineTextmodeLibrary({ globalName: 'Fixture', root })).toThrow(/expected library entry/);
	});

	it('rejects invalid public options', () => {
		const root = path.join(fixturesRoot, 'core');

		expect(() => defineTextmodeLibrary({ globalName: '', root })).toThrow(/globalName/);
		expect(() =>
			defineTextmodeLibrary({ globalName: 'Fixture', plugins: /** @type {never} */ ({}), root })
		).toThrow(/plugins/);
	});
});

function createTemporaryFixture(mutate = () => {}) {
	const root = mkdtempSync(path.join(os.tmpdir(), 'textmode-vite-config-'));
	temporaryRoots.push(root);
	mkdirSync(path.join(root, 'src'));
	writeFileSync(path.join(root, 'src', 'index.ts'), 'export const value = true;\n');
	const manifest = {
		name: 'fixture.js',
		version: '1.0.0',
		main: './dist/fixture.umd.js',
		module: './dist/fixture.esm.js',
		exports: {
			'.': {
				import: './dist/fixture.esm.js',
				require: './dist/fixture.umd.js',
			},
		},
	};
	mutate(manifest);
	writeFileSync(path.join(root, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`);
	return root;
}
