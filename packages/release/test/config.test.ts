import { describe, expect, it } from 'vitest';

import {
	commitlintConfig,
	createReleaseConfig,
	githubAssetsFromPackageJson,
	lintStagedConfig,
	releaseConfig,
} from '../src/index.js';

function findGithubPlugin(plugins: unknown[]): [string, Record<string, unknown>] {
	const entry = plugins.find((plugin) => Array.isArray(plugin) && plugin[0] === '@semantic-release/github');
	return entry as [string, Record<string, unknown>];
}

describe('@textmode/release configuration', () => {
	it('exports the shared release config', () => {
		expect(releaseConfig).toBeTypeOf('object');
		expect(releaseConfig.branches).toEqual(['main', { name: 'beta', prerelease: true }]);
		expect(releaseConfig.tagFormat).toBe('v${version}');
		expect(Array.isArray(releaseConfig.plugins)).toBe(true);
		expect(releaseConfig.plugins.length).toBeGreaterThan(0);
	});

	it('creates a release config with explicit GitHub assets', () => {
		const config = createReleaseConfig({ githubAssets: ['dist/example.esm.js'] });
		const githubPlugin = findGithubPlugin(config.plugins);
		expect(githubPlugin[1].assets).toEqual(['dist/example.esm.js']);
		expect(githubPlugin[1].draftRelease).toBe(true);
	});

	it('publishes GitHub releases as drafts by default', () => {
		const githubPlugin = findGithubPlugin(releaseConfig.plugins);
		expect(githubPlugin[1].draftRelease).toBe(true);
	});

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

	it('exposes the commitlint rules', () => {
		const rules = commitlintConfig.rules as Record<string, unknown[]>;
		expect(commitlintConfig.extends).toEqual(['@commitlint/config-conventional']);
		expect(rules['type-enum'][0]).toBe(2);
		expect(rules['header-max-length']).toEqual([2, 'always', 100]);
		expect(rules['subject-case']).toEqual([0]);
	});

	it('exposes the lint-staged config with an absolute release binary path', () => {
		const task = String(lintStagedConfig['*']);
		expect(task).toContain('textmode-release.js');
		expect(task).toContain('format-staged');
		expect(task).toMatch(/^node "/u);
		expect(task).not.toContain('textmode-lint format');
	});
});
