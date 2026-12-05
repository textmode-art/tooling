import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

const cliPath = fileURLToPath(new URL('../dist/cli/textmode-lint.js', import.meta.url));
const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const temporaryDirectories: string[] = [];

function createFixture(): string {
	const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-lint-cli-'));
	temporaryDirectories.push(projectRoot);
	return projectRoot;
}

function runCli(projectRoot: string, args: string[]) {
	return spawnSync(process.execPath, [cliPath, '--cwd', projectRoot, ...args], {
		encoding: 'utf8',
	});
}

function write(projectRoot: string, relative: string, content: string): string {
	const target = path.join(projectRoot, relative);
	fs.mkdirSync(path.dirname(target), { recursive: true });
	fs.writeFileSync(target, content);
	return target;
}

afterEach(() => {
	for (const directory of temporaryDirectories.splice(0)) {
		fs.rmSync(directory, { recursive: true, force: true });
	}
});

describe('textmode-lint CLI', () => {
	it('rejects an unknown command with usage exit code 2', () => {
		const result = runCli(createFixture(), ['bogus']);
		expect(result.status).toBe(2);
		expect(result.stderr).toContain('Unknown command');
	});

	it('reports its version', () => {
		const manifest = JSON.parse(fs.readFileSync(path.join(packageRoot, 'package.json'), 'utf8')) as {
			version: string;
		};
		const result = runCli(createFixture(), ['--version']);
		expect(result.status).toBe(0);
		expect(result.stdout.trim()).toBe(manifest.version);
	});

	it('formats files in place and checks them with Prettier', () => {
		const projectRoot = createFixture();
		write(projectRoot, 'src/index.ts', 'export const value:number=1;\n');
		write(projectRoot, 'README.md', '# Heading\nSome text.\n');

		const format = runCli(projectRoot, ['format']);
		expect(format.status, format.stderr).toBe(0);
		expect(fs.readFileSync(path.join(projectRoot, 'src', 'index.ts'), 'utf8')).toBe(
			'export const value: number = 1;\n'
		);
		expect(fs.readFileSync(path.join(projectRoot, 'README.md'), 'utf8')).toBe('# Heading\nSome text.\n');

		const check = runCli(projectRoot, ['format:check']);
		expect(check.status, check.stderr).toBe(0);

		write(projectRoot, 'src/extra.ts', 'const x=1;\n');
		const failingCheck = runCli(projectRoot, ['format:check']);
		expect(failingCheck.status).toBe(1);
	});

	it('uses the working directory passed after an engine command', () => {
		const projectRoot = createFixture();
		const target = write(projectRoot, 'src/index.ts', 'const value:number=1;\n');

		const result = spawnSync(process.execPath, [cliPath, 'format', '--cwd', projectRoot, 'src/index.ts'], {
			cwd: os.tmpdir(),
			encoding: 'utf8',
		});

		expect(result.status, result.stderr).toBe(0);
		expect(fs.readFileSync(target, 'utf8')).toBe('const value: number = 1;\n');
	});

	it('uses the shared ignore file only when the project has no .prettierignore', () => {
		const projectRoot = createFixture();
		write(projectRoot, 'src/index.ts', 'const a:number=1;\n');
		write(projectRoot, 'README.md', '# Heading\nSome text.\n');

		const format = runCli(projectRoot, ['format']);
		expect(format.status, format.stderr).toBe(0);
		expect(fs.readFileSync(path.join(projectRoot, 'src', 'index.ts'), 'utf8')).toBe('const a: number = 1;\n');
		expect(fs.readFileSync(path.join(projectRoot, 'README.md'), 'utf8')).toBe('# Heading\nSome text.\n');
	});

	it('lets a project-level .prettierignore win over the shared one', () => {
		const projectRoot = createFixture();
		write(projectRoot, '.prettierignore', 'generated/**\n');
		write(projectRoot, 'src/index.ts', 'const a:number=1;\n');
		write(projectRoot, 'generated/out.ts', 'const b:number=2;\n');

		const format = runCli(projectRoot, ['format']);
		expect(format.status, format.stderr).toBe(0);
		expect(fs.readFileSync(path.join(projectRoot, 'src', 'index.ts'), 'utf8')).toBe('const a: number = 1;\n');
		expect(fs.readFileSync(path.join(projectRoot, 'generated', 'out.ts'), 'utf8')).toBe('const b:number=2;\n');
	});

	it('lints TypeScript with zero local ESLint config using the shared flat config', () => {
		const projectRoot = createFixture();
		write(projectRoot, 'package.json', '{\n\t"name": "zero-config-fixture",\n\t"type": "module"\n}\n');
		write(
			projectRoot,
			'src/index.ts',
			'export function greet(name: string): string {\n\treturn `Hello, ${name}!`;\n}\n'
		);

		const clean = runCli(projectRoot, ['lint']);
		expect(clean.status, `${clean.stdout}\n${clean.stderr}`).toBe(0);

		write(projectRoot, 'src/index.ts', 'export interface Options {}\n');
		const violating = runCli(projectRoot, ['lint']);
		expect(violating.status, `${violating.stdout}\n${violating.stderr}`).toBe(1);
	});

	it('lints TypeScript with a project-level ESLint flat config', () => {
		const projectRoot = createFixture();
		write(projectRoot, 'package.json', '{\n\t"name": "lint-fixture",\n\t"type": "module"\n}\n');
		write(
			projectRoot,
			'eslint.config.js',
			`import config from '${path.join(packageRoot, 'dist', 'index.js')}';\nexport default config;\n`
		);
		write(
			projectRoot,
			'src/index.ts',
			'export function greet(name: string): string {\n\treturn `Hello, ${name}!`;\n}\n'
		);

		const clean = runCli(projectRoot, ['lint']);
		expect(clean.status, `${clean.stdout}\n${clean.stderr}`).toBe(0);

		write(projectRoot, 'src/index.ts', 'export interface Options {}\n');
		const violating = runCli(projectRoot, ['lint']);
		expect(violating.status, `${violating.stdout}\n${violating.stderr}`).toBe(1);
	});

	it('lints and fixes Markdown with the shared markdownlint-cli2 config', () => {
		const projectRoot = createFixture();
		write(projectRoot, 'README.md', '# Heading\n\nSome text.\n');

		const clean = runCli(projectRoot, ['lint:markdown']);
		expect(clean.status, clean.stderr).toBe(0);

		write(projectRoot, 'README.md', '# Heading\n\nSome text.');
		const violating = runCli(projectRoot, ['lint:markdown']);
		expect(violating.status).toBe(1);

		const fixing = runCli(projectRoot, ['lint:markdown', '--fix']);
		expect(fixing.status, fixing.stderr).toBe(0);
		expect(fs.readFileSync(path.join(projectRoot, 'README.md'), 'utf8')).toBe('# Heading\n\nSome text.\n');
	});

	it('merges a project-level markdownlint config with the shared base', () => {
		const projectRoot = createFixture();
		write(projectRoot, '.markdownlint-cli2.jsonc', '{ "ignores": ["ignored.md"] }\n');
		write(projectRoot, 'ignored.md', '# Heading\n\nSome text.');
		write(projectRoot, 'checked.md', '# Heading\n\nSome text.\n');

		const result = runCli(projectRoot, ['lint:markdown']);
		expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
	});

	it('runs the full lint suite through check and stops on failure', () => {
		const projectRoot = createFixture();
		write(projectRoot, 'package.json', '{\n\t"name": "check-fixture",\n\t"type": "module"\n}\n');
		write(
			projectRoot,
			'src/index.ts',
			'export function greet(name: string): string {\n\treturn `Hello, ${name}!`;\n}\n'
		);
		write(projectRoot, 'README.md', '# Heading\n\nSome text.\n');

		const clean = runCli(projectRoot, ['check']);
		expect(clean.status, `${clean.stdout}\n${clean.stderr}`).toBe(0);

		write(projectRoot, 'src/index.ts', 'export interface Options {}\n');
		const failing = runCli(projectRoot, ['check']);
		expect(failing.status).toBe(1);
		expect(failing.stdout).toContain('[textmode-lint] lint');
	});
});
