import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const expectedFiles = ['src', 'index.js', 'index.d.ts', 'README.md'];
const expectedEngines = ['vite', 'vitest', 'terser', 'jsdom', '@vitest/coverage-v8', '@mapwhit/glsl-minify'];
const npmEnvironment = Object.fromEntries(
	Object.entries(process.env).filter(([name]) => !/^(?:npm|pnpm)_/iu.test(name))
);
npmEnvironment.npm_config_cache = path.join(os.tmpdir(), 'textmode-build-npm-cache');

if (manifest.name !== '@textmode/build') {
	throw new Error('Unexpected package name.');
}
if (typeof manifest.version !== 'string' || manifest.version.length === 0) {
	throw new Error('The package version must be a non-empty string.');
}
if (manifest.license !== 'CC0-1.0' || manifest.publishConfig?.access !== 'public') {
	throw new Error('The package must publish publicly under the CC0-1.0 license.');
}
if (manifest.repository?.directory !== 'packages/build') {
	throw new Error('The package repository metadata must identify packages/build.');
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
if (manifest.bin?.['textmode-build'] !== 'src/cli/textmode-build.mjs') {
	throw new Error('The textmode-build binary must point to src/cli/textmode-build.mjs.');
}
if (manifest.exports?.['.']?.import !== './index.js') {
	throw new Error('The package root must export ./index.js for ESM consumers.');
}
if (manifest.exports?.['.']?.types !== './index.d.ts') {
	throw new Error('The package root must export ./index.d.ts for TypeScript consumers.');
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
	'src/cli/textmode-build.mjs',
	'src/internal/engines.mjs',
	'src/lib/vite-config.js',
	'src/lib/vitest-config.js',
	'src/lib/glsl/plugin.js',
	'src/lib/glsl/scanner.js',
	'src/lib/glsl/glsl-minify.d.ts',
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
