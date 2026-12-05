import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

const cliPath = fileURLToPath(new URL('../dist/cli/textmode-release.js', import.meta.url));
const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const temporaryDirectories: string[] = [];

function createRepository(): string {
	const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-release-cli-'));
	temporaryDirectories.push(directory);
	execFileSync('git', ['init'], { cwd: directory });
	return directory;
}

function runCli(directory: string, args: string[]) {
	return spawnSync(process.execPath, [cliPath, '--cwd', directory, ...args], { encoding: 'utf8' });
}

afterEach(() => {
	for (const directory of temporaryDirectories.splice(0)) {
		fs.rmSync(directory, { recursive: true, force: true });
	}
});

describe('textmode-release CLI', () => {
	it('rejects an unknown command with usage exit code 2', () => {
		const result = runCli(os.tmpdir(), ['bogus']);
		expect(result.status).toBe(2);
		expect(result.stderr).toContain('Unknown command');
	});

	it.each(['check', 'prepack'])('rejects the removed %s orchestration command', (command) => {
		const result = runCli(os.tmpdir(), [command]);
		expect(result.status).toBe(2);
		expect(result.stderr).toContain(`Unknown command "${command}"`);
	});

	it('omits removed orchestration commands from help', () => {
		const result = runCli(os.tmpdir(), ['--help']);
		expect(result.status).toBe(0);
		expect(result.stdout).not.toContain('textmode-release check');
		expect(result.stdout).not.toContain('textmode-release prepack');
	});

	it('reports its version', () => {
		const manifest = JSON.parse(fs.readFileSync(path.join(packageRoot, 'package.json'), 'utf8')) as {
			version: string;
		};
		const result = runCli(os.tmpdir(), ['--version']);
		expect(result.status).toBe(0);
		expect(result.stdout.trim()).toBe(manifest.version);
	});

	it('forwards release arguments to semantic-release', () => {
		const result = runCli(os.tmpdir(), ['release', '--help']);
		expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
		expect(result.stdout.toLowerCase()).toContain('semantic-release');
	});

	it('formats staged files through the release-owned lint binary', () => {
		const directory = createRepository();
		fs.mkdirSync(path.join(directory, 'src'));
		const filePath = path.join(directory, 'src', 'index.ts');
		fs.writeFileSync(filePath, 'export const value:number=1;\n');

		const result = runCli(directory, ['format-staged', 'src/index.ts']);
		expect(result.status, result.stderr).toBe(0);
		expect(fs.readFileSync(filePath, 'utf8')).toBe('export const value: number = 1;\n');
	});

	it('rejects format-staged without files', () => {
		const result = runCli(createRepository(), ['format-staged']);
		expect(result.status).toBe(2);
		expect(result.stderr).toContain('requires at least one staged file');
	});

	it('installs portable managed Git hooks without hardcoded absolute binary paths', () => {
		const directory = createRepository();
		const result = runCli(directory, ['hooks']);
		expect(result.status, result.stderr).toBe(0);

		for (const hook of ['commit-msg', 'pre-commit', 'pre-push']) {
			const hookPath = path.join(directory, '.git', 'hooks', hook);
			const content = fs.readFileSync(hookPath, 'utf8');
			expect(content).toContain('# textmode-tooling managed hook');
			expect(content).toContain('./node_modules/.bin');
		}

		const commitMsg = fs.readFileSync(path.join(directory, '.git', 'hooks', 'commit-msg'), 'utf8');
		expect(commitMsg).toContain('textmode-release hook commit-msg "$1"');
		expect(commitMsg).not.toContain(process.execPath);

		const preCommit = fs.readFileSync(path.join(directory, '.git', 'hooks', 'pre-commit'), 'utf8');
		expect(preCommit).toContain('textmode-release hook pre-commit');

		const prePush = fs.readFileSync(path.join(directory, '.git', 'hooks', 'pre-push'), 'utf8');
		expect(prePush).toContain('Direct pushes to');
	});

	it('validates commit messages through the managed commit-msg hook subcommand', () => {
		const directory = createRepository();
		const msgFile = path.join(directory, 'COMMIT_EDITMSG');
		fs.writeFileSync(msgFile, 'feat: add typed hooks\n');
		const valid = runCli(directory, ['hook', 'commit-msg', msgFile]);
		expect(valid.status, `${valid.stdout}\n${valid.stderr}`).toBe(0);

		fs.writeFileSync(msgFile, 'bad commit message\n');
		const invalid = runCli(directory, ['hook', 'commit-msg', msgFile]);
		expect(invalid.status).toBe(1);
	});
});
