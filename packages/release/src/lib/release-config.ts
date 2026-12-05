import fs from 'node:fs';
import path from 'node:path';

/**
 * Branch rule entry in a semantic-release configuration.
 */
export interface ReleaseBranch {
	/** Git branch name or glob. */
	name: string;
	/** Prerelease identifier or toggle. */
	prerelease?: boolean | string;
	/** npm distribution tag channel. */
	channel?: string;
	/** Maintenance branch semver range. */
	range?: string;
}

/**
 * Complete semantic-release configuration object returned by {@link createReleaseConfig}.
 */
export interface ReleaseConfig {
	/** Configured release branches. */
	branches: Array<string | ReleaseBranch>;
	/** Git tag template. */
	tagFormat: string;
	/** Ordered list of semantic-release plugins. */
	plugins: unknown[];
	/** Whether semantic-release runs in dry-run mode. */
	dryRun: boolean;
	/** Whether semantic-release enforces CI environment checks. */
	ci: boolean;
}

/**
 * Mode controlling how `@semantic-release/github` publishes GitHub releases.
 */
export type GitHubReleaseMode = 'draft' | 'direct';

/**
 * Minimal package manifest shape inspected by {@link githubAssetsFromPackageJson}.
 */
export interface PackageExportsSource {
	/** `package.json#exports` field. */
	exports?: unknown;
}

/**
 * Options accepted by {@link createReleaseConfig}.
 */
export interface ReleaseConfigOptions {
	/** JavaScript bundle asset paths attached to the GitHub release. Defaults to assets derived from `package.json#exports`. */
	githubAssets?: string[];
	/** GitHub release visibility mode (`'draft'` or `'direct'`). Defaults to `package.json#textmodeRelease.githubRelease` or `'draft'`. */
	githubRelease?: GitHubReleaseMode | string;
	/** Command executed during `@semantic-release/exec` prepare step. Defaults to `'npm run build --if-present'`. */
	buildCommand?: string;
	/** Files committed back by `@semantic-release/git`. Defaults to `['package.json', 'package-lock.json']`. */
	gitAssets?: string[];
}

function collectBundleAssets(value: unknown, assets: Set<string>): void {
	if (typeof value === 'string') {
		if (value.startsWith('./dist/') && /\.(?:[cm]?js)$/.test(value)) {
			assets.add(value.slice(2));
		}
		return;
	}

	if (Array.isArray(value)) {
		for (const item of value) {
			collectBundleAssets(item, assets);
		}
		return;
	}

	if (value && typeof value === 'object') {
		for (const item of Object.values(value)) {
			collectBundleAssets(item, assets);
		}
	}
}

/**
 * Extract publishable JavaScript bundle asset paths (`dist/*.js`, `*.mjs`, `*.cjs`) from `package.json#exports`.
 *
 * @param packageJson - Parsed `package.json` manifest or partial object containing `exports`.
 * @returns Sorted list of relative bundle paths without a leading `./`.
 */
export function githubAssetsFromPackageJson(packageJson: PackageExportsSource): string[] {
	const assets = new Set<string>();
	collectBundleAssets(packageJson.exports, assets);
	return [...assets].sort();
}

function readCurrentPackageJson(): Record<string, unknown> | undefined {
	const packagePath = path.resolve(process.cwd(), 'package.json');
	if (!fs.existsSync(packagePath)) {
		return undefined;
	}
	return JSON.parse(fs.readFileSync(packagePath, 'utf8')) as Record<string, unknown>;
}

function githubAssetsFromCurrentPackage(): string[] {
	const manifest = readCurrentPackageJson();
	return manifest ? githubAssetsFromPackageJson(manifest) : [];
}

function githubReleaseFromCurrentPackage(): string | undefined {
	const manifest = readCurrentPackageJson();
	const releaseOptions = manifest?.textmodeRelease as { githubRelease?: string } | undefined;
	return releaseOptions?.githubRelease;
}

function githubReleaseToDraft(githubRelease: string | undefined): boolean {
	if (githubRelease === 'direct') {
		return false;
	}
	if (githubRelease !== undefined && githubRelease !== 'draft') {
		console.error(
			`@textmode/release: unknown textmodeRelease.githubRelease value ${JSON.stringify(githubRelease)}; using "draft".`
		);
	}
	return true;
}

/**
 * Create a semantic-release configuration for a `textmode.js` package.
 *
 * @param options - Optional asset, GitHub release mode, build command, and committed asset overrides.
 * @returns Configured semantic-release options object.
 * @example
 * ```ts
 * import { createReleaseConfig } from '@textmode/release';
 *
 * export default createReleaseConfig({ githubRelease: 'direct' });
 * ```
 */
export function createReleaseConfig(options: ReleaseConfigOptions = {}): ReleaseConfig {
	const {
		githubAssets = githubAssetsFromCurrentPackage(),
		githubRelease = githubReleaseFromCurrentPackage(),
		buildCommand = 'npm run build --if-present',
		gitAssets = ['package.json', 'package-lock.json'],
	} = options;
	return {
		branches: [
			'main',
			{
				name: 'beta',
				prerelease: true,
			},
		],
		tagFormat: 'v${version}',
		plugins: [
			[
				'@semantic-release/commit-analyzer',
				{
					releaseRules: [
						{ type: 'feat', release: 'minor' },
						{ type: 'fix', release: 'patch' },
						{ type: 'perf', release: 'patch' },
						{ type: 'refactor', release: 'patch' },
						{ type: 'docs', release: false },
						{ type: 'style', release: false },
						{ type: 'test', release: false },
						{ type: 'chore', release: false },
						{ breaking: true, release: 'major' },
					],
				},
			],
			'@semantic-release/release-notes-generator',
			[
				'@semantic-release/npm',
				{
					npmPublish: false,
				},
			],
			[
				'@semantic-release/exec',
				{
					prepareCmd: buildCommand,
				},
			],
			[
				'@semantic-release/npm',
				{
					npmPublish: true,
				},
			],
			[
				'@semantic-release/git',
				{
					assets: gitAssets,
					message: 'chore(release): ${nextRelease.version} [skip ci]\n\n${nextRelease.notes}',
				},
			],
			[
				'@semantic-release/github',
				{
					assets: githubAssets,
					draftRelease: githubReleaseToDraft(githubRelease),
					successComment: false,
					failComment: false,
					releasedLabels: false,
				},
			],
		],
		dryRun: false,
		ci: true,
	};
}

/**
 * Default static semantic-release configuration with draft GitHub releases and no import-time filesystem side effects.
 */
export const releaseConfig: ReleaseConfig = createReleaseConfig({
	githubAssets: [],
	githubRelease: 'draft',
});

export default releaseConfig;
