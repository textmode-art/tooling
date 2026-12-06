import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

const temporaryDirectories: string[] = [];
const cliPath = fileURLToPath(new URL('../dist/cli/textmode-types.js', import.meta.url));
const browserPreset = fileURLToPath(new URL('../browser-library.json', import.meta.url));
const require = createRequire(import.meta.url);
const typescriptRoot = path.dirname(require.resolve('typescript/package.json'));

function createFixture({ stripInternal = true, unclaimed = false } = {}) {
	const root = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-types-fixture-'));
	temporaryDirectories.push(root);
	fs.mkdirSync(path.join(root, 'src'));
	fs.mkdirSync(path.join(root, 'src', 'nested'));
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
				'./package.json': './package.json',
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
/**
 * Public fixture documentation.
 *
 * @category Fixture API
 * This category payload should not be published in declarations.
 *
 * @categoryDescription Fixture API
 * Additional category metadata for generated API documentation.
 *
 * @example
 * publicValue;
 * @see {@link publicValue}
 */
export const publicValue = 2;
export { nestedValue } from './nested/value.js';
`
	);
	fs.writeFileSync(
		path.join(root, 'src', 'nested', 'value.ts'),
		`/**
 * Nested public fixture documentation.
 *
 * @category Nested API
 * @categoryDescription Nested API
 * Category description that must not be published.
 */
export const nestedValue = 3;
`
	);
	fs.writeFileSync(
		path.join(root, 'src', 'index.test.ts'),
		`import { publicValue } from './index.js';
const checked: number = publicValue;
void checked;
`
	);
	fs.writeFileSync(path.join(root, 'tests', 'consumer.test.ts'), `import '../src/index.js';\n`);
	if (unclaimed) fs.writeFileSync(path.join(root, 'vite.config.ts'), 'export default {};\n');
	return root;
}

function addPackageBackReference(root: string) {
	const dependencyRoot = path.join(root, 'node_modules', 'fixture-extension');
	fs.mkdirSync(dependencyRoot, { recursive: true });
	fs.writeFileSync(
		path.join(dependencyRoot, 'package.json'),
		JSON.stringify({
			name: 'fixture-extension',
			version: '1.0.0',
			type: 'module',
			types: './index.d.ts',
			exports: { '.': { types: './index.d.ts', import: './index.js' } },
			peerDependencies: { 'fixture.textmode.js': '^1.0.0' },
		})
	);
	fs.writeFileSync(
		path.join(dependencyRoot, 'index.d.ts'),
		`import type { PublicValue } from 'fixture.textmode.js';
import type { AddonExtensions } from 'fixture.textmode.js/addon';

declare module 'fixture.textmode.js/addon' {
	interface AddonExtensions {
		extensionValue: PublicValue;
	}
}

export type ExtensionValue = AddonExtensions['extensionValue'];
`
	);
	fs.writeFileSync(
		path.join(root, 'dist', 'types', 'addon.d.ts'),
		`export interface AddonExtensions {}
`
	);
	fs.writeFileSync(
		path.join(root, 'dist', 'types', 'index.d.ts'),
		`import 'fixture-extension';
export interface PublicValue {
	value: number;
}
`
	);

	const manifestPath = path.join(root, 'package.json');
	const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
	manifest.dependencies = { 'fixture-extension': '1.0.0' };
	manifest.exports['./addon'] = {
		types: './dist/types/addon.d.ts',
		import: './dist/fixture.esm.js',
	};
	fs.writeFileSync(manifestPath, JSON.stringify(manifest));
}

function run(root: string, command: string) {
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
		expect(check.stdout).toContain('TypeScript check passed (4 files).');

		const shown = run(root, 'show-config');
		expect(shown.status, shown.stderr).toBe(0);
		expect(JSON.parse(shown.stdout)).toMatchObject({
			packageName: 'fixture.textmode.js',
			unclaimedFiles: [],
			declarations: {
				declarationDir: 'dist/types',
				declarationMap: false,
				strippedDocTags: ['category', 'categoryDescription'],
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
		expect(declaration).toContain('Public fixture documentation.');
		expect(declaration).toContain('@example');
		expect(declaration).toContain('@see {@link publicValue}');
		expect(declaration).not.toContain('@category');
		expect(declaration).not.toContain('category payload should not be published');
		expect(declaration).not.toContain('Additional category metadata');
		const nestedDeclaration = fs.readFileSync(path.join(root, 'dist', 'types', 'nested', 'value.d.ts'), 'utf8');
		expect(nestedDeclaration).toContain('Nested public fixture documentation.');
		expect(nestedDeclaration).not.toContain('@category');
		expect(nestedDeclaration).not.toContain('Category description that must not be published.');
		expect(fs.existsSync(path.join(root, 'dist', 'types', 'index.test.d.ts'))).toBe(false);

		const verify = run(root, 'verify');
		expect(verify.status, verify.stderr).toBe(0);
		expect(verify.stdout).toContain('Published declarations resolve for 1 export(s).');
	}, 15_000);

	it('builds declaration-only source programs when TypeScript emits no output directory', () => {
		const root = createFixture();
		fs.rmSync(path.join(root, 'src', 'index.ts'));
		fs.rmSync(path.join(root, 'src', 'nested'), { recursive: true });
		fs.writeFileSync(
			path.join(root, 'src', 'index.d.ts'),
			'/** @category Fixture API */\nexport declare const declaredValue: number;\n'
		);

		const build = run(root, 'build');

		expect(build.status, build.stderr).toBe(0);
		expect(fs.existsSync(path.join(root, 'dist', 'types'))).toBe(false);
	});

	it('verifies dependencies that reference the package and its exported subpaths', () => {
		const root = createFixture();
		const build = run(root, 'build');
		expect(build.status, build.stderr).toBe(0);
		addPackageBackReference(root);

		const verify = run(root, 'verify');
		expect(verify.status, verify.stderr).toBe(0);
		expect(verify.stdout).toContain('Published declarations resolve for 2 export(s).');
	}, 15_000);

	it('normalizes extensionless relative declaration imports, barrels, and module augmentations for NodeNext consumers', () => {
		const root = createFixture();
		fs.mkdirSync(path.join(root, 'src', 'extensions'), { recursive: true });
		fs.writeFileSync(
			path.join(root, 'src', 'nested', 'index.ts'),
			`export { nestedValue } from './value';
export type NestedConfig = { enabled: boolean };
`
		);
		fs.writeFileSync(
			path.join(root, 'src', 'extensions', 'augment.ts'),
			`import type { NestedConfig } from '../nested';

declare module '../index' {
	interface PublicSurface {
		nestedConfig(): NestedConfig;
	}
}

export {};
`
		);
		fs.writeFileSync(
			path.join(root, 'src', 'index.ts'),
			`import './extensions/augment';
export interface PublicSurface {
	value: number;
}
export const publicValue = 2;
export * from './nested';
export type DynamicNested = import('./nested').NestedConfig;
`
		);
		fs.writeFileSync(
			path.join(root, 'src', 'index.test.ts'),
			`import { publicValue } from './index';\nvoid publicValue;\n`
		);
		fs.writeFileSync(path.join(root, 'tests', 'consumer.test.ts'), `import '../src/index';\n`);

		const check = run(root, 'check');
		expect(check.status, check.stderr).toBe(0);

		const build = run(root, 'build');
		expect(build.status, build.stderr).toBe(0);
		expect(build.stdout).toContain('relative declaration specifier(s) for NodeNext compatibility.');

		const indexDeclaration = fs.readFileSync(path.join(root, 'dist', 'types', 'index.d.ts'), 'utf8');
		expect(indexDeclaration).toContain(`import './extensions/augment.js';`);
		expect(indexDeclaration).toContain(`export * from './nested/index.js';`);
		expect(indexDeclaration).toContain(`import('./nested/index.js').NestedConfig`);

		const nestedDeclaration = fs.readFileSync(path.join(root, 'dist', 'types', 'nested', 'index.d.ts'), 'utf8');
		expect(nestedDeclaration).toContain(`from './value.js'`);

		const augmentDeclaration = fs.readFileSync(
			path.join(root, 'dist', 'types', 'extensions', 'augment.d.ts'),
			'utf8'
		);
		expect(augmentDeclaration).toContain(`from '../nested/index.js'`);
		expect(augmentDeclaration).toContain(`declare module '../index.js'`);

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
