import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import {
	normalizeDeclarationSpecifiers,
	rewriteDeclarationSpecifiers,
} from '../src/internal/declaration-specifiers.js';

const temporaryDirectories: string[] = [];

function createTempDir(): string {
	const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-declaration-specifiers-'));
	temporaryDirectories.push(directory);
	return directory;
}

function writeFiles(root: string, files: Record<string, string>): void {
	for (const [relativePath, content] of Object.entries(files)) {
		const absolutePath = path.join(root, relativePath);
		fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
		fs.writeFileSync(absolutePath, content);
	}
}

afterEach(() => {
	for (const directory of temporaryDirectories.splice(0)) {
		fs.rmSync(directory, { recursive: true, force: true });
	}
});

describe('declaration specifier normalizer', () => {
	it('rewrites extensionless relative file and directory barrel imports, exports, augmentations, and import types', () => {
		const root = createTempDir();
		writeFiles(root, {
			'Textmodifier.d.ts': 'export declare class Textmodifier {}\n',
			'color/index.d.ts': 'export type Color = string;\n',
			'extensions/draw.d.ts': 'export {};\n',
			'compat.d.cts': 'export declare const compat: number;\n',
			'module.d.mts': 'export declare const esmOnly: number;\n',
			'index.d.ts': 'export {};\n',
		});

		const source = `import type { Textmodifier } from './Textmodifier';
import "./extensions/draw";
export * as color from './color';
export { esmOnly } from './module';
export type { Color } from './color/';
export type Dynamic = import('./Textmodifier').Textmodifier;
import legacy = require('./compat');
declare module './Textmodifier' {
	interface Textmodifier {
		extra(): import('./color').Color;
	}
}
export declare const same: typeof legacy;
`;

		const result = rewriteDeclarationSpecifiers(source, path.join(root, 'index.d.ts'));

		expect(result.rewrittenSpecifiers).toBe(9);
		expect(result.code).toBe(`import type { Textmodifier } from './Textmodifier.js';
import "./extensions/draw.js";
export * as color from './color/index.js';
export { esmOnly } from './module.mjs';
export type { Color } from './color/index.js';
export type Dynamic = import('./Textmodifier.js').Textmodifier;
import legacy = require('./compat.cjs');
declare module './Textmodifier.js' {
	interface Textmodifier {
		extra(): import('./color/index.js').Color;
	}
}
export declare const same: typeof legacy;
`);
	});

	it('follows TypeScript file-over-directory precedence unless a trailing slash forces directory resolution', () => {
		const root = createTempDir();
		writeFiles(root, {
			'target.d.ts': 'export declare const fromFile: number;\n',
			'target/index.d.ts': 'export declare const fromDirectory: number;\n',
		});

		const source = `export { fromFile } from './target';
export { fromDirectory } from './target/';
`;

		const result = rewriteDeclarationSpecifiers(source, path.join(root, 'index.d.ts'));

		expect(result.rewrittenSpecifiers).toBe(2);
		expect(result.code).toBe(`export { fromFile } from './target.js';
export { fromDirectory } from './target/index.js';
`);
	});

	it('rewrites dot, parent-dot, dotted filenames, and TypeScript source extensions', () => {
		const root = createTempDir();
		writeFiles(root, {
			'index.d.ts': 'export declare const rootValue: number;\n',
			'nested/index.d.ts': 'export declare const nestedValue: number;\n',
			'nested/widget.core.d.ts': 'export declare const widget: number;\n',
			'nested/esm.d.mts': 'export declare const esm: number;\n',
			'nested/cjs.d.cts': 'export declare const cjs: number;\n',
			'nested/view.d.ts': 'export declare const view: number;\n',
		});

		const source = `export { nestedValue } from '.';
export { rootValue } from '..';
export { widget } from './widget.core';
export { widget as widgetTs } from './widget.core.ts';
export { esm } from './esm.mts';
export { cjs } from './cjs.cts';
export { view } from './view.tsx';
`;

		const result = rewriteDeclarationSpecifiers(source, path.join(root, 'nested', 'consumer.d.ts'));

		expect(result.rewrittenSpecifiers).toBe(7);
		expect(result.code).toBe(`export { nestedValue } from './index.js';
export { rootValue } from '../index.js';
export { widget } from './widget.core.js';
export { widget as widgetTs } from './widget.core.js';
export { esm } from './esm.mjs';
export { cjs } from './cjs.cjs';
export { view } from './view.js';
`);
	});

	it('leaves explicit runtime extensions, bare package specifiers, comments, string literal types, and missing targets untouched', () => {
		const root = createTempDir();
		writeFiles(root, {
			'existing.d.ts': 'export declare const existing: number;\n',
		});

		const source = `/**
 * @example
 * import { existing } from './existing';
 */
import type { Foo } from 'textmode.js';
import type { Bar } from 'node:fs';
export { existing } from './existing.js';
export * from './data.json';
export * from './existing?raw';
export * from './shader.frag';
export * from './missing';
declare module 'textmode.js' {
	interface Augmented {
		path: './existing';
	}
}
export type LiteralPath = './existing';
export type Ignored = Foo | Bar;
`;

		const result = rewriteDeclarationSpecifiers(source, path.join(root, 'index.d.ts'));

		expect(result.rewrittenSpecifiers).toBe(0);
		expect(result.code).toBe(source);
	});

	it('normalizes every declaration file in a directory recursively without modifying non-declaration files', () => {
		const root = createTempDir();
		writeFiles(root, {
			'index.d.ts': `export * from './sub';\n`,
			'sub/index.d.ts': `export { value } from './value';\n`,
			'sub/value.d.ts': `export declare const value: number;\n`,
			'entry.d.mts': `export { value } from './sub/value';\n`,
			'entry.d.cts': `export { value } from './sub/value';\n`,
			'source.ts': `export * from './sub';\n`,
		});

		const result = normalizeDeclarationSpecifiers(root);

		expect(result.rewrittenSpecifiers).toBe(4);
		expect(result.changedFiles).toHaveLength(4);
		expect(fs.readFileSync(path.join(root, 'index.d.ts'), 'utf8')).toBe(`export * from './sub/index.js';\n`);
		expect(fs.readFileSync(path.join(root, 'sub', 'index.d.ts'), 'utf8')).toBe(
			`export { value } from './value.js';\n`
		);
		expect(fs.readFileSync(path.join(root, 'entry.d.mts'), 'utf8')).toBe(
			`export { value } from './sub/value.js';\n`
		);
		expect(fs.readFileSync(path.join(root, 'entry.d.cts'), 'utf8')).toBe(
			`export { value } from './sub/value.js';\n`
		);
		expect(fs.readFileSync(path.join(root, 'source.ts'), 'utf8')).toBe(`export * from './sub';\n`);
	});

	it('returns an empty result when the declaration directory does not exist', () => {
		const missingDirectory = path.join(os.tmpdir(), 'textmode-declaration-specifiers-missing-dir');

		expect(normalizeDeclarationSpecifiers(missingDirectory)).toEqual({
			changedFiles: [],
			rewrittenSpecifiers: 0,
		});
	});
});
