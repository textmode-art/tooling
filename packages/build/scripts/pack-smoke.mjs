import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const packageRoot = process.cwd();
const packageJson = JSON.parse(fs.readFileSync(path.join(packageRoot, 'package.json'), 'utf8'));
const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-build-pack-'));
const consumerRoot = path.join(temporaryRoot, 'consumer');
const npmCache = path.join(temporaryRoot, 'npm-cache');
const require = createRequire(import.meta.url);

function npmEnvironment() {
	const environment = Object.fromEntries(
		Object.entries(process.env).filter(([name]) => !/^(?:npm|pnpm)_/iu.test(name))
	);
	environment.npm_config_cache = npmCache;
	return environment;
}

function pack(packagePath) {
	return JSON.parse(
		execFileSync('npm', ['pack', packagePath, '--json', '--ignore-scripts', '--pack-destination', temporaryRoot], {
			cwd: packageRoot,
			encoding: 'utf8',
			env: npmEnvironment(),
		})
	)[0];
}

try {
	fs.mkdirSync(consumerRoot);
	const buildTarball = path.join(temporaryRoot, pack(packageRoot).filename);
	fs.writeFileSync(
		path.join(consumerRoot, 'package.json'),
		JSON.stringify({
			name: 'textmode-build-pack-consumer',
			private: true,
			type: 'module',
			devDependencies: {
				'@textmode/build': `file:${buildTarball}`,
			},
		})
	);
	execFileSync('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund'], {
		cwd: consumerRoot,
		stdio: 'pipe',
		env: npmEnvironment(),
	});
	execFileSync(
		process.execPath,
		[
			'--input-type=module',
			'--eval',
			'import * as build from "@textmode/build"; if (typeof build.defineTextmodeLibrary !== "function" || typeof build.defineTextmodeProject !== "function" || typeof build.textmodeGlsl !== "function") process.exitCode = 1;',
		],
		{
			cwd: consumerRoot,
			stdio: 'pipe',
		}
	);
	const version = execFileSync(path.join(consumerRoot, 'node_modules/.bin/textmode-build'), ['--version'], {
		cwd: consumerRoot,
		encoding: 'utf8',
	}).trim();
	if (version !== packageJson.version) {
		throw new Error(`Installed textmode-build reported unexpected version ${version}.`);
	}

	fs.writeFileSync(
		path.join(consumerRoot, 'smoke.test.js'),
		'import { expect, test } from "vitest";\ntest("smoke", () => { expect(1).toBe(1); });\n'
	);
	execFileSync(path.join(consumerRoot, 'node_modules/.bin/textmode-build'), ['test'], {
		cwd: consumerRoot,
		stdio: 'pipe',
	});

	fs.writeFileSync(
		path.join(consumerRoot, 'package.json'),
		`${JSON.stringify(
			{
				name: 'smoke.js',
				version: '1.0.0',
				type: 'module',
				main: './dist/smoke.umd.js',
				module: './dist/smoke.esm.js',
				exports: {
					'.': {
						import: './dist/smoke.esm.js',
						require: './dist/smoke.umd.js',
					},
				},
			},
			null,
			2
		)}\n`
	);
	fs.mkdirSync(path.join(consumerRoot, 'src'));
	fs.writeFileSync(path.join(consumerRoot, 'src', 'index.ts'), 'export const value: number = 1;\n');
	fs.writeFileSync(
		path.join(consumerRoot, 'vite.config.mjs'),
		"import { defineTextmodeLibrary } from '@textmode/build';\nexport default defineTextmodeLibrary({ globalName: 'SmokeFixture' });\n"
	);
	execFileSync(path.join(consumerRoot, 'node_modules/.bin/textmode-build'), ['build'], {
		cwd: consumerRoot,
		stdio: 'pipe',
	});
	if (!fs.existsSync(path.join(consumerRoot, 'dist', 'smoke.esm.js'))) {
		throw new Error('textmode-build build did not produce dist/smoke.esm.js.');
	}
	console.log('Packed @textmode/build installed and executed in a clean npm consumer.');
} finally {
	fs.rmSync(temporaryRoot, { recursive: true, force: true });
}
