import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

const temporaryDirectories = [];
const cliPath = path.resolve(new URL('../src/cli/textmode-types.mjs', import.meta.url).pathname);
const browserPreset = path.resolve(new URL('../browser-library.json', import.meta.url).pathname);
const require = createRequire(import.meta.url);
const typescriptRoot = path.dirname(require.resolve('typescript/package.json'));

function createFixture({ stripInternal = true, unclaimed = false } = {}) {
	const root = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-types-fixture-'));
	temporaryDirectories.push(root);
	fs.mkdirSync(path.join(root, 'src'));
	fs.mkdirSync(path.join(root, 'tests'));
	fs.mkdirSync(path.join(root, 'node_modules'));
	fs.symlinkSync(typescriptRoot, path.join(root, 'node_modules', 'typescript'), 'dir');
	fs.writeFileSync(
		path.join(root, 'package.json'),
		JSON.stringify({
			name: 'fixture.textmode.js',
			version: '1.0.0',
			type: 'module',
			textmodeTypes: { stripInternal },
			types: './dist/types/index.d.ts',
			exports: {
				'.': { types: './dist/types/index.d.ts', import: './dist/fixture.esm.js' },
			},
		})
	);
	fs.writeFileSync(
		path.join(root, 'tsconfig.json'),
		JSON.stringify({ extends: browserPreset, include: ['src', 'tests'] })
	);
	fs.writeFileSync(
		path.join(root, 'src', 'index.ts'),
		`/** @internal */
export const internalValue = 1;
export const publicValue = 2;
`
	);
	fs.writeFileSync(
		path.join(root, 'src', 'index.test.ts'),
		`import { publicValue } from './index';
const checked: number = publicValue;
void checked;
`
	);
	fs.writeFileSync(path.join(root, 'tests', 'consumer.test.ts'), `import '../src/index';\n`);
	if (unclaimed) fs.writeFileSync(path.join(root, 'vite.config.ts'), 'export default {};\n');
	return root;
}

function run(root, command) {
	return spawnSync(process.execPath, [cliPath, command, '--cwd', root], { encoding: 'utf8' });
}

afterEach(() => {
	for (const directory of temporaryDirectories.splice(0)) {
		fs.rmSync(directory, { recursive: true, force: true });
	}
});

describe('textmode-types CLI', () => {
	it('checks every claimed authoring file and shows the effective programs', () => {
		const root = createFixture();
		const check = run(root, 'check');
		expect(check.status, check.stderr).toBe(0);
		expect(check.stdout).toContain('TypeScript check passed (3 files).');

		const shown = run(root, 'show-config');
		expect(shown.status, shown.stderr).toBe(0);
		expect(JSON.parse(shown.stdout)).toMatchObject({
			packageName: 'fixture.textmode.js',
			unclaimedFiles: [],
			declarations: {
				declarationDir: 'dist/types',
				declarationMap: false,
				stripInternal: true,
			},
		});
	});

	it('rejects authored TypeScript files that are outside the project', () => {
		const root = createFixture({ unclaimed: true });
		const result = run(root, 'check');
		expect(result.status).toBe(1);
		expect(result.stderr).toContain('vite.config.ts');
	});

	it('builds only production declarations, removes stale output, and verifies package exports', () => {
		const root = createFixture();
		fs.mkdirSync(path.join(root, 'dist', 'types'), { recursive: true });
		fs.writeFileSync(path.join(root, 'dist', 'types', 'stale.d.ts'), 'export {};\n');

		const build = run(root, 'build');
		expect(build.status, build.stderr).toBe(0);
		expect(fs.existsSync(path.join(root, 'dist', 'types', 'stale.d.ts'))).toBe(false);
		const declaration = fs.readFileSync(path.join(root, 'dist', 'types', 'index.d.ts'), 'utf8');
		expect(declaration).toContain('publicValue');
		expect(declaration).not.toContain('internalValue');
		expect(fs.existsSync(path.join(root, 'dist', 'types', 'index.test.d.ts'))).toBe(false);

		const verify = run(root, 'verify');
		expect(verify.status, verify.stderr).toBe(0);
		expect(verify.stdout).toContain('Published declarations resolve for 1 export(s).');
	}, 15_000);

	it('preserves internal declarations unless the package opts into stripping them', () => {
		const root = createFixture({ stripInternal: false });
		const build = run(root, 'build');
		expect(build.status, build.stderr).toBe(0);
		const declaration = fs.readFileSync(path.join(root, 'dist', 'types', 'index.d.ts'), 'utf8');
		expect(declaration).toContain('internalValue');
	});
});
