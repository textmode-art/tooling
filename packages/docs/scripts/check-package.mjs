import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const expectedFiles = ['src', 'index.d.ts', 'README.md'];
const npmEnvironment = Object.fromEntries(
	Object.entries(process.env).filter(([name]) => !/^(?:npm|pnpm)_/iu.test(name))
);
npmEnvironment.npm_config_cache = path.join(os.tmpdir(), 'textmode-docs-npm-cache');

if (manifest.name !== '@textmode/docs') {
	throw new Error('Unexpected package name.');
}
if (typeof manifest.version !== 'string' || manifest.version.length === 0) {
	throw new Error('The package version must be a non-empty string.');
}
if (manifest.license !== 'CC0-1.0' || manifest.publishConfig?.access !== 'public') {
	throw new Error('The package must publish publicly under the CC0-1.0 license.');
}
if (manifest.repository?.directory !== 'packages/docs') {
	throw new Error('The package repository metadata must identify packages/docs.');
}
if (JSON.stringify(manifest.files) !== JSON.stringify(expectedFiles)) {
	throw new Error(`package.json#files must be ${expectedFiles.join(', ')}.`);
}
if (manifest.exports?.['.']?.import !== './src/index.js') {
	throw new Error('The package root must export ./src/index.js for ESM consumers.');
}
if (manifest.exports?.['.']?.types !== './index.d.ts') {
	throw new Error('The package root must export ./index.d.ts for TypeScript consumers.');
}
if (manifest.bin?.['textmode-docs'] !== 'src/cli/textmode-docs.mjs') {
	throw new Error('The textmode-docs binary must point to src/cli/textmode-docs.mjs.');
}
if (manifest.peerDependencies?.typescript !== '>=5.9 <7') {
	throw new Error('TypeScript must remain the only consumer-owned peer dependency.');
}
for (const dependency of [
	'typedoc',
	'typedoc-plugin-frontmatter',
	'typedoc-plugin-markdown',
	'typedoc-vitepress-theme',
]) {
	if (!manifest.dependencies?.[dependency]) {
		throw new Error(`${dependency} must remain an implementation dependency.`);
	}
}

const packResult = JSON.parse(
	execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], {
		cwd: root,
		encoding: 'utf8',
		env: npmEnvironment,
	})
)[0];
const packedFiles = new Set(packResult.files.map((file) => file.path));
for (const expected of ['package.json', 'README.md', 'index.d.ts', 'src/index.js', 'src/cli/textmode-docs.mjs']) {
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
