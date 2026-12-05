import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

const cliPath = fileURLToPath(new URL('../dist/cli/textmode-build.js', import.meta.url));
const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const temporaryDirectories: string[] = [];

function runCli(projectRoot: string, args: string[]) {
	return spawnSync(process.execPath, [cliPath, '--cwd', projectRoot, ...args], {
		encoding: 'utf8',
	});
}

function createFixture(): string {
	const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-build-cli-'));
	temporaryDirectories.push(fixture);
	fs.mkdirSync(path.join(fixture, 'src'));
	fs.writeFileSync(
		path.join(fixture, 'package.json'),
		`${JSON.stringify(
			{
				name: 'cli.fixture.js',
				version: '1.0.0',
				type: 'module',
				main: './dist/cli.fixture.umd.js',
				module: './dist/cli.fixture.esm.js',
				exports: {
					'.': {
						import: './dist/cli.fixture.esm.js',
						require: './dist/cli.fixture.umd.js',
					},
				},
			},
			null,
			2
		)}\n`
	);
	fs.writeFileSync(path.join(fixture, 'src', 'index.ts'), 'export const value: number = 1;\n');
	return fixture;
}

function writeViteConfig(fixture: string): void {
	fs.writeFileSync(
		path.join(fixture, 'vite.config.mjs'),
		`import { defineTextmodeLibrary } from ${JSON.stringify(path.join(packageRoot, 'dist', 'index.js'))};\nexport default defineTextmodeLibrary({ globalName: 'CliFixture' });\n`
	);
}

afterEach(() => {
	for (const directory of temporaryDirectories.splice(0)) {
		fs.rmSync(directory, { recursive: true, force: true });
	}
});

describe('textmode-build CLI', () => {
	it('rejects an unknown command with usage exit code 2', () => {
		const result = runCli(os.tmpdir(), ['bogus']);
		expect(result.status).toBe(2);
		expect(result.stderr).toContain('Unknown command');
	});

	it('reports its version', () => {
		const manifest = JSON.parse(fs.readFileSync(path.join(packageRoot, 'package.json'), 'utf8')) as {
			version: string;
		};
		const result = runCli(os.tmpdir(), ['--version']);
		expect(result.status).toBe(0);
		expect(result.stdout.trim()).toBe(manifest.version);
	});

	it('forwards dev, preview, and test:watch to their engines', () => {
		for (const command of ['dev', 'preview']) {
			const result = runCli(os.tmpdir(), [command, '--help']);
			expect(result.status, `${command} --help`).toBe(0);
			expect(result.stdout.toLowerCase()).toContain('vite');
		}
		const watch = runCli(os.tmpdir(), ['test:watch', '--help']);
		expect(watch.status, watch.stderr).toBe(0);
		expect(watch.stdout.toLowerCase()).toContain('vitest');
	});

	it('builds a library fixture through Vite', () => {
		const fixture = createFixture();
		writeViteConfig(fixture);

		const result = runCli(fixture, ['build']);
		expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
		expect(fs.existsSync(path.join(fixture, 'dist', 'cli.fixture.esm.js'))).toBe(true);
		expect(fs.existsSync(path.join(fixture, 'dist', 'cli.fixture.umd.js'))).toBe(true);
	});

	it('runs Vitest and reports a failing suite with exit code 1', () => {
		const fixture = createFixture();
		fs.writeFileSync(
			path.join(fixture, 'smoke.test.js'),
			'import { expect, test } from \'vitest\';\ntest("passes", () => { expect(1).toBe(1); });\n'
		);

		const passing = runCli(fixture, ['test']);
		expect(passing.status, `${passing.stdout}\n${passing.stderr}`).toBe(0);

		fs.writeFileSync(
			path.join(fixture, 'smoke.test.js'),
			'import { expect, test } from \'vitest\';\ntest("fails", () => { expect(1).toBe(2); });\n'
		);
		const failing = runCli(fixture, ['test']);
		expect(failing.status).toBe(1);
	});
});
