import { createLintConfig } from './packages/lint/dist/index.js';

export default [
	...createLintConfig({
		environment: 'node',
		ignores: ['**/dist/**', 'docs/api/**', 'packages/*/test/fixtures/**', 'packages/release/*.cjs'],
		rules: {
			'jsdoc/require-description': 'off',
			'jsdoc/tag-lines': 'off',
			'jsdoc/check-tag-names': [
				'error',
				{
					definedTags: ['packageDocumentation', 'category', 'categoryDescription', 'internal', 'remarks'],
				},
			],
		},
	}),
	{
		files: ['packages/*/test/**/*.ts'],
		rules: {
			'@typescript-eslint/no-explicit-any': 'off',
		},
	},
];
