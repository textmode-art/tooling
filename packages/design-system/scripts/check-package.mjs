import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const packageJson = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const publicFiles = ['styles.css', 'tokens.css', 'foundations.css', 'primitives.css'];
const internalSelectorPattern = /\.(?:snap-section|section-rail|mobile-pager|site-header|landing-)/;

for (const file of publicFiles) {
	if (!existsSync(path.join(root, file))) {
		throw new Error(`Missing public stylesheet: ${file}`);
	}
	if (packageJson.exports[`./${file}`] !== `./${file}`) {
		throw new Error(`package.json must export ./${file}.`);
	}
}

const styles = await readFile(path.join(root, 'styles.css'), 'utf8');
const expectedImports = publicFiles.slice(1).map((file) => `@import './${file}';`);
const actualImports = [...styles.matchAll(/@import\s+['"](.+?)['"];/g)].map((match) => {
	return `@import '${match[1]}';`;
});
if (JSON.stringify(actualImports) !== JSON.stringify(expectedImports)) {
	throw new Error(`styles.css import order must be ${expectedImports.join(', ')}.`);
}

const cssSources = await Promise.all(
	publicFiles.map(async (file) => ({
		file,
		contents: await readFile(path.join(root, file), 'utf8'),
	}))
);

const tokenSource = cssSources.find(({ file }) => file === 'tokens.css').contents;
const invalidTypeSteps = [...tokenSource.matchAll(/--tm-type-[\w-]+:\s*([^;]+);/g)].flatMap(([, value]) =>
	[...value.matchAll(/(?<![\w.-])(\d*\.?\d+)rem\b/g)]
		.map(([, size]) => Number(size))
		.filter((size) => !Number.isInteger(size * 2))
);
if (invalidTypeSteps.length) {
	throw new Error('Monogram --tm-type-* tokens must use whole-rem or half-rem steps.');
}
const fluidTypeTokens = [...tokenSource.matchAll(/(--tm-type-[\w-]+):\s*([^;]+);/g)]
	.filter(([, , value]) => /\b(?:calc|clamp|max|min)\(|(?<![\w.-])\d*\.?\d+(?:em|%|vmax|vmin|vh|vw)\b/.test(value))
	.map(([, name]) => name);
if (fluidTypeTokens.length) {
	throw new Error(`Monogram type tokens must use fixed rem values: ${fluidTypeTokens.join(', ')}.`);
}

for (const { file, contents } of cssSources) {
	if (/url\s*\(/i.test(contents)) {
		throw new Error(`${file} must not reference assets.`);
	}
	if (internalSelectorPattern.test(contents)) {
		throw new Error(`${file} contains a product-specific selector.`);
	}
	assertBalancedBraces(file, contents);
}

const readme = await readFile(path.join(root, 'README.md'), 'utf8');
const tokens = tokenNames(tokenSource);
for (const token of tokens) {
	if (!readme.includes(`\`${token}\``)) {
		throw new Error(`README.md must document ${token}.`);
	}
}

const primitiveSelectors = selectorNames(cssSources.find(({ file }) => file === 'primitives.css').contents);
for (const selector of primitiveSelectors) {
	if (!readme.includes(`\`${selector}\``)) {
		throw new Error(`README.md must document ${selector}.`);
	}
}

console.log(`Design-system package contract passed for ${publicFiles.length} public stylesheets.`);

function assertBalancedBraces(file, contents) {
	let depth = 0;
	for (const character of contents) {
		if (character === '{') depth += 1;
		if (character === '}') depth -= 1;
		if (depth < 0) throw new Error(`${file} closes a CSS block before it opens one.`);
	}
	if (depth !== 0) throw new Error(`${file} has unbalanced CSS blocks.`);
}

function tokenNames(contents) {
	return [...new Set([...contents.matchAll(/(--tm-[\w-]+)\s*:/g)].map((match) => match[1]))];
}

function selectorNames(contents) {
	return [...new Set([...contents.matchAll(/(\.tm-[\w-]+)/g)].map((match) => match[1]))];
}
