import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

const temporaryDirectories = [];
const cliPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/cli/textmode-project.mjs');

function createFixture({ failScript } = {}) {
	const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-project-'));
	temporaryDirectories.push(directory);
	const npmCliPath = path.join(directory, 'fake-npm.mjs');
	const logPath = path.join(directory, 'commands.log');
	const failureClause = failScript ? `if (script === ${JSON.stringify(failScript)}) process.exit(17);` : '';

	fs.writeFileSync(path.join(directory, '.nvmrc'), '24\n');
	fs.writeFileSync(
		path.join(directory, 'package.json'),
		JSON.stringify({
			devEngines: {
				runtime: { name: 'node', version: '^24.0.0', onFail: 'error' },
			},
			devDependencies: { '@types/node': '^24.0.0' },
		})
	);

	fs.writeFileSync(
		npmCliPath,
		[
			"import fs from 'node:fs';",
			'const script = process.argv[3];',
			`fs.appendFileSync(${JSON.stringify(logPath)}, script + '\\n');`,
			failureClause,
		].join('\n')
	);

	return { directory, logPath, npmCliPath };
}

function runProjectCommand(fixture, command) {
	return execFileSync(process.execPath, [cliPath, command], {
		cwd: fixture.directory,
		env: { ...process.env, npm_execpath: fixture.npmCliPath },
		encoding: 'utf8',
	});
}

function readCommands(fixture) {
	return fs.readFileSync(fixture.logPath, 'utf8').trim().split('\n');
}

afterEach(() => {
	for (const directory of temporaryDirectories.splice(0)) {
		fs.rmSync(directory, { recursive: true, force: true });
	}
});

describe('textmode-project', () => {
	it('runs the shared check sequence in order', () => {
		const fixture = createFixture();

		runProjectCommand(fixture, 'check');

		expect(readCommands(fixture)).toEqual([
			'format:check',
			'lint',
			'lint:markdown',
			'typecheck',
			'docs:check',
			'test',
			'build',
			'types:verify',
		]);
	});

	it('stops at the first failed check', () => {
		const fixture = createFixture({ failScript: 'typecheck' });

		expect(() => runProjectCommand(fixture, 'check')).toThrow();
		expect(readCommands(fixture)).toEqual(['format:check', 'lint', 'lint:markdown', 'typecheck']);
	});

	it('rejects a project whose Node version contract has drifted', () => {
		const fixture = createFixture();
		fs.writeFileSync(path.join(fixture.directory, '.nvmrc'), '22\n');

		expect(() => runProjectCommand(fixture, 'check')).toThrow();
		expect(fs.existsSync(fixture.logPath)).toBe(false);
	});

	it('runs the publication validation sequence', () => {
		const fixture = createFixture();

		runProjectCommand(fixture, 'prepack');

		expect(readCommands(fixture)).toEqual(['build', 'types:verify']);
	});

	it('rejects unsupported commands', () => {
		const fixture = createFixture();

		expect(() => runProjectCommand(fixture, 'release')).toThrow();
		expect(fs.existsSync(fixture.logPath)).toBe(false);
	});
});
