import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { createReleaseConfig, githubAssetsFromPackageJson, releaseConfig, type ReleaseConfig } from '../src/index.js';

const originalCwd = process.cwd();
const temporaryDirectories: string[] = [];

function withPackageFixture(packageJson: Record<string, unknown>): void {
	const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-release-config-'));
	temporaryDirectories.push(directory);
	fs.writeFileSync(path.join(directory, 'package.json'), JSON.stringify(packageJson));
	process.chdir(directory);
}

function githubPlugin(config: ReleaseConfig): [string, Record<string, unknown>] {
	return config.plugins.find((plugin) => Array.isArray(plugin) && plugin[0] === '@semantic-release/github') as [
		string,
		Record<string, unknown>,
	];
}

afterEach(() => {
	vi.restoreAllMocks();
	process.chdir(originalCwd);
	for (const directory of temporaryDirectories.splice(0)) {
		fs.rmSync(directory, { recursive: true, force: true });
	}
});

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

describe('createReleaseConfig GitHub release mode', () => {
	it('publishes GitHub releases as drafts by default', () => {
		expect(githubPlugin(releaseConfig)[1].draftRelease).toBe(true);
		expect(githubPlugin(createReleaseConfig())[1].draftRelease).toBe(true);
	});

	it('publishes directly when githubRelease is "direct"', () => {
		const config = createReleaseConfig({ githubRelease: 'direct' });
		expect(githubPlugin(config)[1].draftRelease).toBe(false);
	});

	it('publishes as a draft when githubRelease is "draft"', () => {
		const config = createReleaseConfig({ githubRelease: 'draft' });
		expect(githubPlugin(config)[1].draftRelease).toBe(true);
	});

	it('reads githubRelease from the consumer package.json field', () => {
		withPackageFixture({ name: 'fixture', textmodeRelease: { githubRelease: 'direct' } });
		expect(githubPlugin(createReleaseConfig())[1].draftRelease).toBe(false);

		withPackageFixture({ name: 'fixture', textmodeRelease: { githubRelease: 'draft' } });
		expect(githubPlugin(createReleaseConfig())[1].draftRelease).toBe(true);
	});

	it('warns and falls back to a draft for an unknown githubRelease value', () => {
		const warn = vi.spyOn(console, 'error').mockImplementation(() => {});
		const config = createReleaseConfig({ githubRelease: 'published' });
		expect(githubPlugin(config)[1].draftRelease).toBe(true);
		expect(warn).toHaveBeenCalledTimes(1);
		expect(String(warn.mock.calls[0][0])).toContain('unknown textmodeRelease.githubRelease value');
	});

	it('keeps the draft default when the package.json has no textmodeRelease field', () => {
		withPackageFixture({ name: 'fixture' });
		expect(githubPlugin(createReleaseConfig())[1].draftRelease).toBe(true);
	});
});
