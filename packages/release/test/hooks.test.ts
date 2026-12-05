import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

const temporaryDirectories: string[] = [];
const cliPath = fileURLToPath(new URL('../dist/cli/textmode-release.js', import.meta.url));

function createRepository(): string {
	const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-hooks-'));
	temporaryDirectories.push(directory);
	execFileSync('git', ['init'], { cwd: directory });
	return directory;
}

afterEach(() => {
	for (const directory of temporaryDirectories.splice(0)) {
		fs.rmSync(directory, { recursive: true, force: true });
	}
});

describe('install-git-hooks', () => {
	it('installs managed executable hooks with PATH setup', () => {
		const directory = createRepository();
		execFileSync(process.execPath, [cliPath, 'hooks'], { cwd: directory });

		const hookPath = path.join(directory, '.git', 'hooks', 'pre-push');
		const hookContent = fs.readFileSync(hookPath, 'utf8');
		expect(hookContent).toContain('# textmode-tooling managed hook');
		expect(hookContent).toContain('export PATH');
		expect(hookContent).toContain('./node_modules/.bin');
		expect(fs.statSync(hookPath).mode & 0o111).not.toBe(0);
	});

	it('does not overwrite unmanaged hooks', () => {
		const directory = createRepository();
		const hookPath = path.join(directory, '.git', 'hooks', 'pre-push');
		fs.writeFileSync(hookPath, '#!/bin/sh\necho custom\n');

		execFileSync(process.execPath, [cliPath, 'hooks'], { cwd: directory });
		expect(fs.readFileSync(hookPath, 'utf8')).toBe('#!/bin/sh\necho custom\n');
	});

	it('updates previously installed managed hooks on rerun', () => {
		const directory = createRepository();

		execFileSync(process.execPath, [cliPath, 'hooks'], { cwd: directory });

		const hookPath = path.join(directory, '.git', 'hooks', 'pre-commit');
		const firstContent = fs.readFileSync(hookPath, 'utf8');
		expect(firstContent).toContain('# textmode-tooling managed hook');

		fs.writeFileSync(hookPath, `${firstContent}# appended comment\n`);

		execFileSync(process.execPath, [cliPath, 'hooks'], { cwd: directory });

		const updatedContent = fs.readFileSync(hookPath, 'utf8');
		expect(updatedContent).toContain('# textmode-tooling managed hook');
		expect(updatedContent).toContain('export PATH');
		expect(updatedContent).not.toContain('# appended comment');
	});

	it('replaces the legacy Husky hook path', () => {
		const directory = createRepository();
		execFileSync('git', ['config', '--local', 'core.hooksPath', '.husky/_'], { cwd: directory });

		execFileSync(process.execPath, [cliPath, 'hooks'], { cwd: directory });

		expect(() =>
			execFileSync('git', ['config', '--local', '--get', 'core.hooksPath'], { cwd: directory })
		).toThrow();
		expect(fs.existsSync(path.join(directory, '.git', 'hooks', 'pre-push'))).toBe(true);
	});
});
