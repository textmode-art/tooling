import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();
const tokens = await readFile(path.join(root, 'tokens.css'), 'utf8');
const foundations = await readFile(path.join(root, 'foundations.css'), 'utf8');
const primitives = await readFile(path.join(root, 'primitives.css'), 'utf8');
const fixture = await readFile(path.join(root, 'tests/fixture-consumer.html'), 'utf8');

const declarations = Object.fromEntries(
	[...tokens.matchAll(/\s(--tm-[\w-]+):\s*([^;]+);/g)].map((match) => [match[1], match[2]])
);

function computedToken(name, visited = new Set()) {
	if (visited.has(name)) throw new Error(`Circular token reference: ${name}`);
	const declaration = declarations[name];
	assert.ok(declaration, `Missing token: ${name}`);
	visited.add(name);
	return declaration.replace(/var\((--tm-[\w-]+)\)/g, (_, reference) => {
		return computedToken(reference, new Set(visited));
	});
}

test('fixture consumer imports the aggregate stylesheet only', () => {
	assert.match(fixture, /href="\.\.\/\.\.\/styles\.css"/);
	assert.doesNotMatch(fixture, /(?:tokens|foundations|primitives)\.css/);
});

test('computed foundation tokens retain the textmode landing palette', () => {
	assert.equal(computedToken('--tm-ink'), '#0a0a0a');
	assert.equal(computedToken('--tm-paper'), '#f2f2ec');
	assert.equal(computedToken('--tm-signal'), '#b11226');
	assert.equal(computedToken('--tm-focus'), '#f2f2ec');
	assert.equal(computedToken('--tm-section-height'), 'calc(100svh - 3.75rem)');
});

test('Monogram type tokens stay on the half-rem scale', () => {
	for (const [name, value] of Object.entries(declarations)) {
		if (!name.startsWith('--tm-type-')) continue;
		assert.doesNotMatch(value, /\b(?:calc|clamp|max|min)\(|\d*\.?\d+(?:em|%|vmax|vmin|vh|vw)\b/);
		for (const [, size] of value.matchAll(/(?<![\w.-])(\d*\.?\d+)rem\b/g)) {
			assert.equal(Number.isInteger(Number(size) * 2), true, `${name} contains ${size}rem`);
		}
	}
	assert.equal(computedToken('--tm-type-control'), '1.5rem');
	assert.equal(computedToken('--tm-type-copy'), '1.5rem');
	assert.equal(computedToken('--tm-type-title'), '6rem');
});

test('tokens target document roots and shadow hosts without a theme selector', () => {
	assert.match(tokens, /:root,\s*:host\s*\{/);
	assert.doesNotMatch(tokens, /\.tm-theme|\[data-theme/);
	assert.equal(computedToken('--tm-ink'), '#0a0a0a');
	assert.equal(computedToken('--tm-paper'), '#f2f2ec');
});

test('fixture primitives and accessibility contracts stay available', () => {
	for (const selector of [
		'.tm-command',
		'.tm-command--signal',
		'.tm-rule-panel',
		'.tm-ledger-row',
		'.tm-status-signal',
		'.tm-sr-only',
	]) {
		assert.match(primitives, new RegExp(selector.replace('.', '\\.') + '(?:\\s|,|\\{|:)'));
	}
	assert.match(foundations, /color-scheme:\s*dark/);
	assert.match(foundations, /:focus-visible/);
	assert.match(foundations, /@media \(forced-colors: active\)/);
	assert.match(foundations, /@media \(prefers-reduced-motion: reduce\)/);
});
