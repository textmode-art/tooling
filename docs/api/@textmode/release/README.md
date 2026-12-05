[**textmode-tooling v0.0.0**](../../README.md)

***

[textmode-tooling](../../README.md) / @textmode/release

# @textmode/release

Shared semantic-release, commitlint, lint-staged, and managed Git-hook tooling for the `textmode.js` ecosystem.

## Interfaces

| Interface | Description |
| ------ | ------ |
| [PackageExportsSource](interfaces/PackageExportsSource.md) | Minimal package manifest shape inspected by [githubAssetsFromPackageJson](functions/githubAssetsFromPackageJson.md). |
| [ReleaseBranch](interfaces/ReleaseBranch.md) | Branch rule entry in a semantic-release configuration. |
| [ReleaseConfig](interfaces/ReleaseConfig.md) | Complete semantic-release configuration object returned by [createReleaseConfig](functions/createReleaseConfig.md). |
| [ReleaseConfigOptions](interfaces/ReleaseConfigOptions.md) | Options accepted by [createReleaseConfig](functions/createReleaseConfig.md). |

## Type Aliases

| Type Alias | Description |
| ------ | ------ |
| [CommitlintConfig](type-aliases/CommitlintConfig.md) | Shared commitlint configuration object type. |
| [GitHubReleaseMode](type-aliases/GitHubReleaseMode.md) | Mode controlling how `@semantic-release/github` publishes GitHub releases. |
| [LintStagedConfig](type-aliases/LintStagedConfig.md) | Shared lint-staged configuration object type. |

## Variables

| Variable | Description |
| ------ | ------ |
| [commitlintConfig](variables/commitlintConfig.md) | Shared commitlint configuration extending `@commitlint/config-conventional`. |
| [lintStagedConfig](variables/lintStagedConfig.md) | Shared lint-staged configuration that formats staged files via `textmode-release format-staged`. |
| [releaseConfig](variables/releaseConfig.md) | Default static semantic-release configuration with draft GitHub releases and no import-time filesystem side effects. |

## Functions

| Function | Description |
| ------ | ------ |
| [createReleaseConfig](functions/createReleaseConfig.md) | Create a semantic-release configuration for a `textmode.js` package. |
| [githubAssetsFromPackageJson](functions/githubAssetsFromPackageJson.md) | Extract publishable JavaScript bundle asset paths (`dist/*.js`, `*.mjs`, `*.cjs`) from `package.json#exports`. |
