import fs from 'node:fs';
import path from 'node:path';

function collectBundleAssets(value, assets) {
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

export function githubAssetsFromPackageJson(packageJson) {
	const assets = new Set();
	collectBundleAssets(packageJson.exports, assets);
	return [...assets].sort();
}

function githubAssetsFromCurrentPackage() {
	const packagePath = path.resolve(process.cwd(), 'package.json');
	if (!fs.existsSync(packagePath)) {
		return [];
	}

	return githubAssetsFromPackageJson(JSON.parse(fs.readFileSync(packagePath, 'utf8')));
}

function githubReleaseFromCurrentPackage() {
	const packagePath = path.resolve(process.cwd(), 'package.json');
	if (!fs.existsSync(packagePath)) {
		return undefined;
	}

	return JSON.parse(fs.readFileSync(packagePath, 'utf8'))?.textmodeRelease?.githubRelease;
}

/**
 * Resolve the GitHub release mode to the `@semantic-release/github`
 * `draftRelease` boolean. Drafts are the default; `direct` publishes the
 * release immediately. Unknown values warn and fall back to the default.
 */
function githubReleaseToDraft(githubRelease) {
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

export function createReleaseConfig({
	githubAssets = githubAssetsFromCurrentPackage(),
	githubRelease = githubReleaseFromCurrentPackage(),
} = {}) {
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
					prepareCmd: 'npm run build --if-present',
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
					assets: ['package.json', 'package-lock.json'],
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

export default createReleaseConfig();
