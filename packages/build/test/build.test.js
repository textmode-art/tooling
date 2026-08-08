import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { build, createLogger } from 'vite';

import { defineTextmodeLibrary } from '../index.js';

const fixtureRoot = path.resolve(import.meta.dirname, 'fixtures/addon');
const distRoot = path.join(fixtureRoot, 'dist');
const fixtureNodeModules = path.join(fixtureRoot, 'node_modules');
const esmPath = path.join(distRoot, 'textmode.fixture.esm.js');
const umdPath = path.join(distRoot, 'textmode.fixture.umd.js');
const warnings = [];

beforeAll(async () => {
	rmSync(distRoot, { force: true, recursive: true });
	rmSync(fixtureNodeModules, { force: true, recursive: true });
	const peerRoot = path.join(fixtureNodeModules, 'textmode.js');
	mkdirSync(peerRoot, { recursive: true });
	writeFileSync(
		path.join(peerRoot, 'package.json'),
		`${JSON.stringify({ name: 'textmode.js', version: '0.0.0', type: 'module', exports: './index.js' })}\n`
	);
	writeFileSync(
		path.join(peerRoot, 'index.js'),
		"export const peerValue = 'peer';\nexport const implementation = 'UNUSED_PEER_IMPLEMENTATION';\n"
	);
	const logger = createLogger('silent');
	const originalWarn = logger.warn;
	logger.warn = (message, options) => {
		warnings.push(message);
		originalWarn(message, options);
	};

	const plugin = {
		name: 'fixture-plugin',
		transform(code, id) {
			return id.endsWith('/src/index.ts') ? code.replace('__PLUGIN_VALUE__', 'plugin-applied') : null;
		},
	};

	await build({
		...defineTextmodeLibrary({
			globalName: 'TextmodeFixture',
			plugins: [plugin],
			root: fixtureRoot,
		}),
		configFile: false,
		customLogger: logger,
		logLevel: 'silent',
	});
});

afterAll(() => {
	rmSync(distRoot, { force: true, recursive: true });
	rmSync(fixtureNodeModules, { force: true, recursive: true });
});

describe('built library contract', () => {
	it('builds exact ESM and UMD files without configuration warnings', () => {
		expect(readFileSync(esmPath, 'utf8')).toBeTruthy();
		expect(readFileSync(umdPath, 'utf8')).toBeTruthy();
		expect(warnings).toEqual([]);
	});

	it('imports ESM with external peers preserved', async () => {
		const source = readFileSync(esmPath, 'utf8');

		expect(source).toContain('from"textmode.js"');
		expect(source).not.toContain('UNUSED_PEER_IMPLEMENTATION');
	});

	it('executes UMD against the textmode global and exposes matching exports', async () => {
		const source = readFileSync(umdPath, 'utf8');
		const context = {
			textmode: {
				peerValue: 'peer',
			},
		};

		vm.runInNewContext(source, context);
		const umdExports = context.TextmodeFixture;
		const esmExports = await import(`${pathToFileURL(esmPath).href}?test=${Date.now()}`);

		expect(Object.keys(umdExports).sort()).toEqual(Object.keys(esmExports).sort());
		expect(umdExports.usedValue).toBe('used:peer');
		expect(umdExports.version).toBe('1.2.3');
		expect(umdExports.minified).toBe(true);
		expect(umdExports.pluginValue).toBe('plugin-applied');
	});

	it('mangles unquoted underscore properties and preserves quoted ones', () => {
		for (const source of [readFileSync(esmPath, 'utf8'), readFileSync(umdPath, 'utf8')]) {
			expect(source).not.toContain('_internalMethod');
			expect(source).toContain('_quotedMethod');
		}
	});

	it('retains pure annotations in the ESM output', () => {
		const source = readFileSync(esmPath, 'utf8');

		expect(source).toMatch(/\/\*\s*[#@]__PURE__\s*\*\//);
	});

	it('allows a downstream bundle to remove unused exports', async () => {
		const output = await build({
			configFile: false,
			logLevel: 'silent',
			build: {
				write: false,
				lib: {
					entry: path.join(fixtureRoot, 'tests', 'downstream.ts'),
					formats: ['es'],
				},
				rolldownOptions: {
					external: ['textmode.js'],
				},
			},
			resolve: {
				alias: {
					'textmode.fixture.js': esmPath,
				},
			},
		});
		const chunks = Array.isArray(output) ? output.flatMap((result) => result.output) : output.output;
		const source = chunks.find((chunk) => chunk.type === 'chunk').code;

		expect(source).toContain('used:');
		expect(source).not.toContain('UNUSED_EXPORT_MARKER');
	});
});
