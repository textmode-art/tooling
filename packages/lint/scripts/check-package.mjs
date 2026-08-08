import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const expectedFiles = [
	'src',
	'index.js',
	'index.d.ts',
	'prettier.json',
	'.prettierignore',
	'markdownlint-cli2.jsonc',
	'README.md',
];
const expectedEngines = [
	'eslint',
	'prettier',
	'markdownlint-cli2',
	'@eslint/js',
	'typescript-eslint',
	'globals',
	'eslint-plugin-jsdoc',
	'markdownlint-cli2-formatter-default',
];
const npmEnvironment = Object.fromEntries(
	Object.entries(process.env).filter(([name]) => !/^(?:npm|pnpm)_/iu.test(name))
);
npmEnvironment.npm_config_cache = path.join(os.tmpdir(), 'textmode-lint-npm-cache');

if (manifest.name !== '@textmode/lint') {
	throw new Error('Unexpected package name.');
}
if (typeof manifest.version !== 'string' || manifest.version.length === 0) {
	throw new Error('The package version must be a non-empty string.');
}
if (manifest.license !== 'CC0-1.0' || manifest.publishConfig?.access !== 'public') {
	throw new Error('The package must publish publicly under the CC0-1.0 license.');
}
if (manifest.repository?.directory !== 'packages/lint') {
	throw new Error('The package repository metadata must identify packages/lint.');
}
if (JSON.stringify(manifest.files) !== JSON.stringify(expectedFiles)) {
	throw new Error(`package.json#files must be ${expectedFiles.join(', ')}.`);
}
if (manifest.peerDependencies !== undefined) {
	throw new Error('The package must not declare peer dependencies; every engine is owned.');
}
for (const dependency of expectedEngines) {
	if (!manifest.dependencies?.[dependency]) {
		throw new Error(`${dependency} must remain an implementation dependency.`);
	}
}
if (manifest.bin?.['textmode-lint'] !== 'src/cli/textmode-lint.mjs') {
	throw new Error('The textmode-lint binary must point to src/cli/textmode-lint.mjs.');
}
if (manifest.exports?.['.']?.import !== './index.js') {
	throw new Error('The package root must export ./index.js for ESM consumers.');
}
if (manifest.exports?.['.']?.types !== './index.d.ts') {
	throw new Error('The package root must export ./index.d.ts for TypeScript consumers.');
}
if (manifest.exports?.['./prettier'] !== './prettier.json') {
	throw new Error('The ./prettier subpath must export ./prettier.json.');
}
if (manifest.exports?.['./markdownlint'] !== './markdownlint-cli2.jsonc') {
	throw new Error('The ./markdownlint subpath must export ./markdownlint-cli2.jsonc.');
}

const packResult = JSON.parse(
	execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], {
		cwd: root,
		encoding: 'utf8',
		env: npmEnvironment,
	})
)[0];
const packedFiles = new Set(packResult.files.map((file) => file.path));
for (const expected of [
	'package.json',
	'README.md',
	'index.js',
	'index.d.ts',
	'prettier.json',
	'.prettierignore',
	'markdownlint-cli2.jsonc',
	'src/cli/textmode-lint.mjs',
	'src/internal/engines.mjs',
]) {
	if (!packedFiles.has(expected)) {
		throw new Error(`Packed package is missing ${expected}.`);
	}
}
for (const file of packedFiles) {
	if (file.startsWith('test/') || file.startsWith('scripts/')) {
		throw new Error(`Packed package contains internal development file ${file}.`);
	}
}

console.log(`Package contract passed with ${packedFiles.size} packed files.`);
