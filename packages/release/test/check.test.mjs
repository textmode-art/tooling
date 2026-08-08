import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

const cliPath = fileURLToPath(new URL('../src/cli/textmode-release.mjs', import.meta.url));
const temporaryDirectories = [];

function createFixture() {
	const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-check-'));
	temporaryDirectories.push(directory);
	return directory;
}

function runRelease(directory, args) {
	return execFileSync(process.execPath, [cliPath, ...args], { cwd: directory, encoding: 'utf8' });
}

afterEach(() => {
	for (const directory of temporaryDirectories.splice(0)) {
		fs.rmSync(directory, { recursive: true, force: true });
	}
});

describe('textmode-release check', () => {
	it('rejects a project whose Node version contract has drifted', () => {
		const directory = createFixture();
		fs.writeFileSync(path.join(directory, '.nvmrc'), '22\n');

		expect(() => runRelease(directory, ['check'])).toThrow();
	});

	it('rejects a project without a package.json', () => {
		const directory = createFixture();
		fs.writeFileSync(path.join(directory, '.nvmrc'), '24\n');

		expect(() => runRelease(directory, ['check'])).toThrow();
	});

	it('rejects a project with a mismatched devEngines contract', () => {
		const directory = createFixture();
		fs.writeFileSync(path.join(directory, '.nvmrc'), '24\n');
		fs.writeFileSync(
			path.join(directory, 'package.json'),
			JSON.stringify({
				name: 'fixture',
				devEngines: { runtime: { name: 'node', version: '^22.0.0', onFail: 'error' } },
			})
		);

		expect(() => runRelease(directory, ['check'])).toThrow();
	});

	it('rejects unsupported commands', () => {
		const directory = createFixture();

		expect(() => runRelease(directory, ['bogus'])).toThrow(/Unknown command/);
	});
});
