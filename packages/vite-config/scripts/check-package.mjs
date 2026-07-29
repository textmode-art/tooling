import { readFile } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const manifest = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const expectedFiles = ['index.js', 'index.d.ts', 'README.md'];

if (manifest.name !== '@textmode/vite-config') {
	throw new Error('Unexpected package name.');
}
if (manifest.version !== '0.1.0') {
	throw new Error('The initial package version must be 0.1.0.');
}
if (JSON.stringify(manifest.files) !== JSON.stringify(expectedFiles)) {
	throw new Error(`package.json#files must be ${expectedFiles.join(', ')}.`);
}
if (manifest.exports?.['.']?.import !== './index.js') {
	throw new Error('The package root must export ./index.js for ESM consumers.');
}
if (manifest.exports?.['.']?.types !== './index.d.ts') {
	throw new Error('The package root must export ./index.d.ts for TypeScript consumers.');
}
if (!manifest.peerDependencies?.vite || !manifest.peerDependencies?.terser) {
	throw new Error('Vite and Terser must remain peer dependencies.');
}

console.log('Package manifest contract passed.');
