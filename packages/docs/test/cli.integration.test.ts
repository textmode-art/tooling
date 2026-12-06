import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

const temporaryDirectories: string[] = [];
const cliPath = fileURLToPath(new URL('../dist/cli/textmode-docs.js', import.meta.url));
const entryPath = fileURLToPath(new URL('../dist/index.js', import.meta.url));

function createFixture(): string {
	const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-docs-cli-'));
	temporaryDirectories.push(projectRoot);
	fs.mkdirSync(path.join(projectRoot, 'src'));
	fs.mkdirSync(path.join(projectRoot, 'examples', 'hello'), { recursive: true });
	fs.writeFileSync(
		path.join(projectRoot, 'package.json'),
		JSON.stringify({
			name: 'fixture.textmode.js',
			description: 'Fixture package description',
			type: 'module',
		})
	);
	fs.writeFileSync(
		path.join(projectRoot, 'tsconfig.json'),
		JSON.stringify({
			compilerOptions: {
				target: 'ES2022',
				module: 'ESNext',
				moduleResolution: 'Bundler',
				strict: true,
			},
			include: ['src'],
		})
	);
	fs.writeFileSync(
		path.join(projectRoot, 'src', 'index.ts'),
		`/**
 * Return a friendly greeting.
 *
 * @example
 * greet('Ada');
 */
export function greet(name: string): string {
	return \`Hello, \${name}!\`;
}
`
	);
	fs.writeFileSync(path.join(projectRoot, 'examples', 'index.html'), '<script>fetch("./manifest.json")</script>\n');
	fs.writeFileSync(
		path.join(projectRoot, 'examples', 'manifest.json'),
		JSON.stringify({
			version: 1,
			description: 'Fixture examples',
			groups: [
				{
					name: 'Basics',
					description: 'Basic examples',
					examples: [
						{
							title: 'Hello',
							description: 'Hello example',
							sourceFile: 'examples/hello/sketch.js',
						},
					],
				},
			],
		})
	);
	fs.writeFileSync(
		path.join(projectRoot, 'examples', 'hello', 'sketch.js'),
		`/**
 * @title Hello
 */
const t = textmode.create({
	width: window.innerWidth,
	height: window.innerHeight,
	fontSize: 8,
});
const label = t.layers.add();
const left = -Math.floor(t.grid.cols / 2);
const top = -Math.floor(t.grid.rows / 2);

function windowResized() {
	resizeCanvas(window.innerWidth, window.innerHeight);
}
`
	);
	return projectRoot;
}

function runCli(projectRoot: string, args: string[]) {
	return spawnSync(process.execPath, [cliPath, ...args, '--cwd', projectRoot], {
		encoding: 'utf8',
	});
}

async function waitFor(predicate: () => boolean, timeout = 15_000): Promise<void> {
	const deadline = Date.now() + timeout;
	while (Date.now() < deadline) {
		if (predicate()) return;
		await new Promise((resolve) => setTimeout(resolve, 100));
	}
	throw new Error(`Condition was not met within ${timeout}ms.`);
}

afterEach(() => {
	for (const directory of temporaryDirectories.splice(0)) {
		fs.rmSync(directory, { recursive: true, force: true });
	}
});

describe('textmode-docs CLI', () => {
	it('rejects unknown options with usage exit code 2', () => {
		const result = spawnSync(process.execPath, [cliPath, 'check', '--unknown'], {
			encoding: 'utf8',
		});
		expect(result.status).toBe(2);
		expect(result.stderr).toContain('Unknown option');
	});

	it('supports help and validation for dates reconcile', () => {
		const help = spawnSync(process.execPath, [cliPath, 'dates', 'reconcile', '--help'], {
			encoding: 'utf8',
		});
		expect(help.status).toBe(0);
		expect(help.stdout).toContain('textmode-docs dates reconcile');

		const invalid = spawnSync(process.execPath, [cliPath, 'dates', 'reconcile'], {
			encoding: 'utf8',
		});
		expect(invalid.status).toBe(2);
	});

	it('shows configuration without running TypeDoc', () => {
		const projectRoot = createFixture();
		const result = runCli(projectRoot, ['check', '--show-config']);
		expect(result.status).toBe(0);
		expect(JSON.parse(result.stdout)).toMatchObject({
			packageName: 'fixture.textmode.js',
			packageDescription: 'Fixture package description',
			command: {
				name: 'check',
				emit: 'temporary',
				strict: true,
			},
		});
		expect(result.stderr).toBe('');
	});

	it('builds documentation to a custom output directory', () => {
		const projectRoot = createFixture();
		const outputDir = path.join(projectRoot, 'custom-api');
		const build = runCli(projectRoot, ['build', '--out', outputDir]);
		expect(build.status, build.stderr).toBe(0);
		expect(fs.readFileSync(path.join(outputDir, 'index.md'), 'utf8')).toContain(
			'description: Fixture package description'
		);
	}, 30_000);

	it('updates links idempotently and validates from fresh temporary output', () => {
		const projectRoot = createFixture();
		const firstLinks = runCli(projectRoot, ['links', 'add']);
		expect(firstLinks.status, firstLinks.stderr).toBe(0);
		const sourceAfterFirstRun = fs.readFileSync(path.join(projectRoot, 'src', 'index.ts'), 'utf8');
		expect(sourceAfterFirstRun).toContain('https://code.textmode.art/api/fixture.textmode.js/functions/greet');

		const secondLinks = runCli(projectRoot, ['links', 'add']);
		expect(secondLinks.status, secondLinks.stderr).toBe(0);
		expect(fs.readFileSync(path.join(projectRoot, 'src', 'index.ts'), 'utf8')).toBe(sourceAfterFirstRun);
		expect(secondLinks.stdout).toContain('Inserted 0 API reference link(s) in 0 file(s).');

		const staleOutput = path.join(projectRoot, 'api', 'fixture.textmode.js');
		fs.mkdirSync(staleOutput, { recursive: true });
		fs.writeFileSync(path.join(staleOutput, 'stale.md'), '# stale\n');
		const check = runCli(projectRoot, ['check']);
		expect(check.status, `${check.stdout}\n${check.stderr}`).toBe(0);
		expect(check.stdout).toContain('Results: 1 passed, 0 failed.');
		expect(fs.readdirSync(staleOutput)).toEqual(['stale.md']);
	}, 60_000);

	it('checks every configured API entry point', () => {
		const projectRoot = createFixture();
		fs.writeFileSync(
			path.join(projectRoot, 'src', 'font.ts'),
			`/**
 * Return a font label.
 *
 * @example
 * fontLabel('Ada');
 */
export function fontLabel(name: string): string {
	return name;
}
`
		);
		fs.writeFileSync(
			path.join(projectRoot, 'textmode.docs.config.mjs'),
			`import { defineDocs } from ${JSON.stringify(entryPath)};\nexport default defineDocs({ entryPoints: ['src/index.ts', 'src/font.ts'], examples: false, checks: { apiLinks: [], docstrings: ['function'], examples: ['function'] } });\n`
		);
		const check = runCli(projectRoot, ['api-check']);
		expect(check.status, `${check.stdout}\n${check.stderr}`).toBe(0);
		expect(check.stdout).toContain('Scanned 2 documented public API reflections from src/index.ts, src/font.ts.');
	}, 30_000);

	it('watches with an initial render and a source-triggered rebuild', async () => {
		const projectRoot = createFixture();
		const generatedFunction = path.join(projectRoot, 'api', 'fixture.textmode.js', 'functions', 'greet.md');
		const child = spawn(process.execPath, [cliPath, 'watch', '--cwd', projectRoot], {
			stdio: ['ignore', 'pipe', 'pipe'],
		});
		let stdout = '';
		let stderr = '';
		child.stdout.setEncoding('utf8');
		child.stderr.setEncoding('utf8');
		child.stdout.on('data', (chunk: string) => {
			stdout += chunk;
		});
		child.stderr.on('data', (chunk: string) => {
			stderr += chunk;
		});

		try {
			await waitFor(
				() =>
					fs.existsSync(generatedFunction) &&
					fs.readFileSync(generatedFunction, 'utf8').includes('Return a friendly greeting.')
			);
			fs.writeFileSync(
				path.join(projectRoot, 'src', 'index.ts'),
				`/**
 * Return an updated greeting.
 *
 * @example
 * greet('Ada');
 */
export function greet(name: string): string {
	return \`Hello, \${name}!\`;
}
`
			);
			await waitFor(
				() =>
					fs.existsSync(generatedFunction) &&
					fs.readFileSync(generatedFunction, 'utf8').includes('Return an updated greeting.')
			);
			expect(child.exitCode, `${stdout}\n${stderr}`).toBeNull();
		} finally {
			child.kill('SIGTERM');
			if (child.exitCode === null) {
				await new Promise((resolve) => child.once('exit', resolve));
			}
		}
	}, 45_000);
});
