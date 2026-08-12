import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const expectedFiles = ['src', 'index.js', 'index.d.ts', 'commitlint.config.cjs', 'lint-staged.config.cjs', 'README.md'];
const expectedEngines = [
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
];
const removedOrchestration = ['@textmode/build', '@textmode/docs', '@textmode/tsconfig'];
const npmEnvironment = Object.fromEntries(
	Object.entries(process.env).filter(([name]) => !/^(?:npm|pnpm)_/iu.test(name))
);
npmEnvironment.npm_config_cache = path.join(os.tmpdir(), 'textmode-release-npm-cache');

if (manifest.name !== '@textmode/release') {
	throw new Error('Unexpected package name.');
}
if (typeof manifest.version !== 'string' || manifest.version.length === 0) {
	throw new Error('The package version must be a non-empty string.');
}
if (manifest.license !== 'CC0-1.0' || manifest.publishConfig?.access !== 'public') {
	throw new Error('The package must publish publicly under the CC0-1.0 license.');
}
if (manifest.repository?.directory !== 'packages/release') {
	throw new Error('The package repository metadata must identify packages/release.');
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
for (const dependency of removedOrchestration) {
	if (manifest.dependencies?.[dependency]) {
		throw new Error(`Project orchestration dependency ${dependency} must be removed from @textmode/release.`);
	}
}
if (manifest.bin?.['textmode-release'] !== 'src/cli/textmode-release.mjs') {
	throw new Error('The textmode-release binary must point to src/cli/textmode-release.mjs.');
}
if (manifest.exports?.['.']?.import !== './index.js') {
	throw new Error('The package root must export ./index.js for ESM consumers.');
}
if (manifest.exports?.['.']?.types !== './index.d.ts') {
	throw new Error('The package root must export ./index.d.ts for TypeScript consumers.');
}
if (manifest.exports?.['./commitlint'] !== './commitlint.config.cjs') {
	throw new Error('The ./commitlint subpath must export ./commitlint.config.cjs.');
}
if (manifest.exports?.['./lint-staged'] !== './lint-staged.config.cjs') {
	throw new Error('The ./lint-staged subpath must export ./lint-staged.config.cjs.');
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
	'commitlint.config.cjs',
	'lint-staged.config.cjs',
	'src/cli/textmode-release.mjs',
	'src/internal/engines.mjs',
	'src/internal/hooks.mjs',
	'src/husky/pre-push',
	'src/lib/release-config.js',
	'src/lib/commitlint-config.js',
	'src/lib/lint-staged.js',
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
