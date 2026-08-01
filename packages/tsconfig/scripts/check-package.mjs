import fs from 'node:fs';

const manifest = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const expectedExports = [
	'./strict.json',
	'./browser.json',
	'./browser-library.json',
	'./node.json',
	'./node-tooling.json',
	'./base.json',
	'./typecheck.json',
	'./build.json',
	'./dist.json',
];

for (const exportPath of expectedExports) {
	if (!manifest.exports?.[exportPath]) {
		throw new Error(`Missing package export ${exportPath}.`);
	}
	JSON.parse(fs.readFileSync(new URL(`..${exportPath.slice(1)}`, import.meta.url), 'utf8'));
}
if (manifest.bin?.['textmode-types'] !== 'src/cli/textmode-types.mjs') {
	throw new Error('The textmode-types binary is not exported from the expected path.');
}
if (manifest.peerDependencies?.typescript !== '>=6 <7') {
	throw new Error('The TypeScript peer range must match the tested compatibility contract.');
}

console.log('Package exports and TypeScript presets are valid.');
