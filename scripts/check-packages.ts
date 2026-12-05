import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { publint } from 'publint';
import { formatMessage } from 'publint/utils';

interface PackageContract {
	dir: string;
	name: string;
	binName: string;
	binPath: string;
	requiredExports: string[];
	requiredPackedFiles: string[];
	expectedDependencies?: string[];
	expectedPeerDependencies?: Record<string, string>;
	attwExcludeEntrypoints?: string[];
}

const CONTRACTS: readonly PackageContract[] = [
	{
		dir: 'packages/tsconfig',
		name: '@textmode/tsconfig',
		binName: 'textmode-types',
		binPath: 'dist/cli/textmode-types.js',
		requiredExports: [
			'.',
			'./strict.json',
			'./browser.json',
			'./browser-library.json',
			'./node.json',
			'./node-tooling.json',
			'./base.json',
			'./typecheck.json',
			'./build.json',
			'./dist.json',
			'./package.json',
		],
		requiredPackedFiles: [
			'package.json',
			'README.md',
			'LICENSE',
			'dist/index.js',
			'dist/index.d.ts',
			'dist/cli/textmode-types.js',
			'strict.json',
			'browser.json',
			'browser-library.json',
			'node.json',
			'node-tooling.json',
		],
		expectedPeerDependencies: { typescript: '>=6 <7' },
	},
	{
		dir: 'packages/lint',
		name: '@textmode/lint',
		binName: 'textmode-lint',
		binPath: 'dist/cli/textmode-lint.js',
		requiredExports: ['.', './eslint', './node', './prettier', './markdownlint', './package.json'],
		requiredPackedFiles: [
			'package.json',
			'README.md',
			'LICENSE',
			'dist/index.js',
			'dist/index.d.ts',
			'dist/node.js',
			'dist/node.d.ts',
			'dist/cli/textmode-lint.js',
			'prettier.json',
			'.prettierignore',
			'markdownlint-cli2.jsonc',
		],
		expectedDependencies: [
			'eslint',
			'prettier',
			'markdownlint-cli2',
			'@eslint/js',
			'typescript-eslint',
			'globals',
			'eslint-plugin-jsdoc',
			'markdownlint-cli2-formatter-default',
		],
		attwExcludeEntrypoints: ['markdownlint'],
	},
	{
		dir: 'packages/build',
		name: '@textmode/build',
		binName: 'textmode-build',
		binPath: 'dist/cli/textmode-build.js',
		requiredExports: ['.', './package.json'],
		requiredPackedFiles: [
			'package.json',
			'README.md',
			'LICENSE',
			'dist/index.js',
			'dist/index.d.ts',
			'dist/cli/textmode-build.js',
			'dist/lib/vite-config.js',
			'dist/lib/vitest-config.js',
			'dist/lib/glsl/plugin.js',
		],
		expectedDependencies: ['vite', 'vitest', 'terser', 'jsdom', '@vitest/coverage-v8', '@mapwhit/glsl-minify'],
	},
	{
		dir: 'packages/release',
		name: '@textmode/release',
		binName: 'textmode-release',
		binPath: 'dist/cli/textmode-release.js',
		requiredExports: ['.', './commitlint', './lint-staged', './package.json'],
		requiredPackedFiles: [
			'package.json',
			'README.md',
			'LICENSE',
			'dist/index.js',
			'dist/index.d.ts',
			'dist/cli/textmode-release.js',
			'commitlint.config.cjs',
			'lint-staged.config.cjs',
		],
		expectedDependencies: [
			'semantic-release',
			'@commitlint/cli',
			'@commitlint/config-conventional',
			'lint-staged',
			'@semantic-release/commit-analyzer',
			'@semantic-release/exec',
			'@semantic-release/git',
			'@semantic-release/github',
			'@semantic-release/npm',
			'@semantic-release/release-notes-generator',
			'@textmode/lint',
		],
		attwExcludeEntrypoints: ['commitlint', 'lint-staged'],
	},
	{
		dir: 'packages/docs',
		name: '@textmode/docs',
		binName: 'textmode-docs',
		binPath: 'dist/cli/textmode-docs.js',
		requiredExports: ['.', './package.json'],
		requiredPackedFiles: [
			'package.json',
			'README.md',
			'LICENSE',
			'dist/index.js',
			'dist/index.d.ts',
			'dist/cli/textmode-docs.js',
		],
		expectedDependencies: [
			'typedoc',
			'typedoc-plugin-frontmatter',
			'typedoc-plugin-markdown',
			'typedoc-vitepress-theme',
		],
		expectedPeerDependencies: { typescript: '>=5.9 <7' },
	},
];

const workspaceRoot = process.cwd();
const npmEnvironment = Object.fromEntries(
	Object.entries(process.env).filter(([name]) => !/^(?:npm|pnpm)_/iu.test(name))
);
npmEnvironment.npm_config_cache = path.join(os.tmpdir(), 'textmode-tooling-check-npm-cache');

function assert(condition: unknown, message: string): void {
	if (!condition) {
		throw new Error(message);
	}
}

async function checkContract(contract: PackageContract): Promise<void> {
	const pkgDir = path.join(workspaceRoot, contract.dir);
	const manifest = JSON.parse(fs.readFileSync(path.join(pkgDir, 'package.json'), 'utf8')) as {
		name: string;
		version: string;
		license: string;
		description?: string;
		repository?: { directory?: string; url?: string };
		publishConfig?: { access?: string };
		engines?: { node?: string };
		bin?: Record<string, string>;
		exports?: Record<string, unknown>;
		dependencies?: Record<string, string>;
		peerDependencies?: Record<string, string>;
	};

	assert(manifest.name === contract.name, `${contract.dir}: unexpected name "${manifest.name}".`);
	assert(typeof manifest.version === 'string' && manifest.version.length > 0, `${contract.name}: missing version.`);
	assert(manifest.license === 'MIT', `${contract.name}: license must be MIT.`);
	assert(manifest.publishConfig?.access === 'public', `${contract.name}: publishConfig.access must be public.`);
	assert(
		typeof manifest.description === 'string' && manifest.description.length > 0,
		`${contract.name}: missing description.`
	);
	assert(
		manifest.repository?.directory === contract.dir,
		`${contract.name}: repository.directory must be ${contract.dir}.`
	);
	assert(manifest.engines?.node === '>=24.0.0', `${contract.name}: engines.node must be >=24.0.0.`);
	assert(
		manifest.bin?.[contract.binName] === contract.binPath,
		`${contract.name}: bin.${contract.binName} must be ${contract.binPath}.`
	);

	for (const exportKey of contract.requiredExports) {
		assert(
			manifest.exports && Object.hasOwn(manifest.exports, exportKey),
			`${contract.name}: missing export ${exportKey}.`
		);
	}

	for (const dep of contract.expectedDependencies ?? []) {
		assert(manifest.dependencies?.[dep], `${contract.name}: missing dependency ${dep}.`);
	}

	if (contract.expectedPeerDependencies) {
		for (const [peer, range] of Object.entries(contract.expectedPeerDependencies)) {
			assert(
				manifest.peerDependencies?.[peer] === range,
				`${contract.name}: peerDependencies.${peer} must be "${range}".`
			);
		}
	} else {
		assert(manifest.peerDependencies === undefined, `${contract.name}: must not declare peerDependencies.`);
	}

	const packResult = JSON.parse(
		execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], {
			cwd: pkgDir,
			encoding: 'utf8',
			env: npmEnvironment,
		})
	)[0] as { files: Array<{ path: string }> };

	const packedFiles = new Set(packResult.files.map((file) => file.path));
	for (const expected of contract.requiredPackedFiles) {
		assert(packedFiles.has(expected), `${contract.name}: packed tarball is missing ${expected}.`);
	}
	for (const file of packedFiles) {
		assert(
			!file.startsWith('test/') && !file.startsWith('scripts/') && !file.startsWith('src/'),
			`${contract.name}: packed tarball contains internal file ${file}.`
		);
	}

	const { messages } = await publint({ pkgDir, strict: true });
	const errors = messages.filter((message) => message.type === 'error');
	if (errors.length > 0) {
		const formatted = errors.map((message) => formatMessage(message, manifest)).join('\n');
		throw new Error(`${contract.name}: publint reported errors:\n${formatted}`);
	}

	const temporaryDir = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-attw-'));
	try {
		execFileSync('pnpm', ['pack', '--pack-destination', temporaryDir], {
			cwd: pkgDir,
			stdio: 'pipe',
		});
		const tarballFile = fs.readdirSync(temporaryDir).find((entry) => entry.endsWith('.tgz'));
		assert(tarballFile, `${contract.name}: pnpm pack did not emit a tarball.`);
		const tarballPath = path.join(temporaryDir, tarballFile!);
		const attwBin = path.join(workspaceRoot, 'node_modules', '.bin', 'attw');
		const attwArgs = [tarballPath, '--profile', 'esm-only', '--ignore-rules', 'cjs-resolves-to-esm'];
		if (contract.attwExcludeEntrypoints?.length) {
			attwArgs.push('--exclude-entrypoints', ...contract.attwExcludeEntrypoints);
		}
		execFileSync(attwBin, attwArgs, {
			cwd: workspaceRoot,
			stdio: 'inherit',
		});
	} finally {
		fs.rmSync(temporaryDir, { recursive: true, force: true });
	}

	console.log(`✓ ${contract.name} (${packedFiles.size} packed files, publint & attw passed)`);
}

for (const contract of CONTRACTS) {
	await checkContract(contract);
}
