/**
 * Shared ESLint flat configurations for the `textmode.js` ecosystem.
 *
 * @packageDocumentation
 */

import js from '@eslint/js';
import type { Linter } from 'eslint';
import { defineConfig } from 'eslint/config';
import jsdoc from 'eslint-plugin-jsdoc';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * Target runtime environment for {@link createLintConfig}.
 */
export type LintEnvironment = 'browser' | 'node';

/**
 * Configuration options for {@link createLintConfig}.
 */
export interface CreateLintConfigOptions {
	/** Runtime globals preset to apply. Defaults to `'browser'`. */
	environment?: LintEnvironment;
	/** File glob patterns checked by the preset. */
	files?: string[];
	/** Additional directory or file ignore patterns. */
	ignores?: string[];
	/** Optional ESLint rule overrides merged into the base config. */
	rules?: Linter.RulesRecord;
}

const DEFAULT_IGNORES = ['dist', 'node_modules', 'coverage', 'docs', 'api'];

const SHARED_RULES: Linter.RulesRecord = {
	'jsdoc/require-jsdoc': 'off',
	'jsdoc/require-description': 'warn',
	'jsdoc/check-values': 'error',
	'jsdoc/check-param-names': 'error',
	'jsdoc/check-tag-names': 'error',
	'jsdoc/check-types': 'off',
	'jsdoc/no-undefined-types': 'off',
	'jsdoc/require-returns': 'off',
	'jsdoc/require-param': 'off',
	'jsdoc/tag-lines': ['warn', 'any', { startLines: 1 }],
	'@typescript-eslint/no-empty-object-type': ['error', { allowInterfaces: 'with-single-extends' }],
	'@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
	'@typescript-eslint/no-explicit-any': 'warn',
};

/**
 * Create a composed ESLint flat configuration for browser libraries or Node.js tooling.
 *
 * @param options - Optional environment, glob, ignore, and rule overrides.
 * @returns ESLint flat configuration array.
 * @example
 * ```ts
 * import { createLintConfig } from '@textmode/lint';
 *
 * export default createLintConfig({ environment: 'node' });
 * ```
 */
export function createLintConfig(options: CreateLintConfigOptions = {}): Linter.Config[] {
	const environment = options.environment ?? 'browser';
	const files =
		options.files ?? (environment === 'node' ? ['**/*.{ts,mts,cts,js,mjs,cjs}'] : ['src/**/*.{ts,mts,js,mjs}']);
	const ignores = [...new Set([...DEFAULT_IGNORES, ...(options.ignores ?? [])])];

	return defineConfig(
		{
			ignores,
		},
		{
			extends: [
				js.configs.recommended,
				...tseslint.configs.recommended,
				jsdoc.configs['flat/recommended-typescript'],
			],
			files,
			languageOptions: {
				ecmaVersion: environment === 'node' ? 2022 : 2020,
				globals: environment === 'node' ? globals.node : globals.browser,
			},
			rules: {
				...SHARED_RULES,
				...(options.rules ?? {}),
			},
		}
	);
}

/**
 * Default ESLint flat configuration for `textmode.js` browser libraries.
 */
const config: Linter.Config[] = createLintConfig({ environment: 'browser' });

export default config;
