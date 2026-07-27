import { describe, expect, it } from 'vitest';

import { githubAssetsFromPackageJson } from '../index.js';

describe('githubAssetsFromPackageJson', () => {
	it('derives JavaScript bundles from package exports', () => {
		expect(
			githubAssetsFromPackageJson({
				exports: {
					'.': {
						import: './dist/example.esm.js',
						require: './dist/example.umd.js',
						types: './dist/types/index.d.ts',
					},
				},
			})
		).toEqual(['dist/example.esm.js', 'dist/example.umd.js']);
	});
});
