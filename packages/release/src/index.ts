/**
 * Shared semantic-release, commitlint, lint-staged, and managed Git-hook tooling for the `textmode.js` ecosystem.
 *
 * @packageDocumentation
 */

export {
	createReleaseConfig,
	githubAssetsFromPackageJson,
	releaseConfig,
	type GitHubReleaseMode,
	type PackageExportsSource,
	type ReleaseBranch,
	type ReleaseConfig,
	type ReleaseConfigOptions,
} from './lib/release-config.js';
export { commitlintConfig, type CommitlintConfig } from './lib/commitlint-config.js';
export { lintStagedConfig, type LintStagedConfig } from './lib/lint-staged.js';
