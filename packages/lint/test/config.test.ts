import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import lintConfig, { createLintConfig } from '../src/index.js';
import nodeLintConfig from '../src/node.js';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function readJson(relative: string): Record<string, unknown> {
	return JSON.parse(fs.readFileSync(path.join(packageRoot, relative), 'utf8')) as Record<string, unknown>;
}

function readJsonc(relative: string): Record<string, unknown> {
	let source = fs.readFileSync(path.join(packageRoot, relative), 'utf8');
	source = source.replace(/^\s*\/\/.*$/gmu, '');
	source = source.replace(/,\s*([}\]])/gu, '$1');
	return JSON.parse(source) as Record<string, unknown>;
}

describe('@textmode/lint configuration', () => {
	it('exports browser and node ESLint flat config arrays and a composable factory', () => {
		expect(Array.isArray(lintConfig)).toBe(true);
		expect(lintConfig.length).toBeGreaterThan(0);
		expect(Array.isArray(nodeLintConfig)).toBe(true);
		expect(nodeLintConfig.length).toBeGreaterThan(0);
		expect(Array.isArray(createLintConfig({ environment: 'node', ignores: ['tmp'] }))).toBe(true);
	});

	it('shares the expected Prettier options', () => {
		const prettier = readJson('prettier.json');
		expect(prettier).toMatchObject({
			semi: true,
			singleQuote: true,
			tabWidth: 4,
			useTabs: true,
			trailingComma: 'es5',
			printWidth: 120,
			bracketSpacing: true,
			arrowParens: 'always',
			endOfLine: 'lf',
		});
	});

	it('ships a markdownlint-cli2 config with rules, globs, ignores, and formatters', () => {
		const markdownlint = readJsonc('markdownlint-cli2.jsonc');
		expect(markdownlint.globs).toEqual(['**/*.md']);
		expect(markdownlint.ignores).toContain('node_modules/**');
		expect(Array.isArray(markdownlint.outputFormatters)).toBe(true);
		expect(markdownlint.config).toBeTypeOf('object');
		expect((markdownlint.config as Record<string, unknown>).MD004).toEqual({ style: 'dash' });
	});

	it('owns every engine and declares no peer dependencies', () => {
		const manifest = readJson('package.json');
		expect(manifest.peerDependencies).toBeUndefined();
		const dependencies = manifest.dependencies as Record<string, string>;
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
		for (const engine of expectedEngines) {
			expect(dependencies[engine], engine).toBeTypeOf('string');
		}
	});
});
