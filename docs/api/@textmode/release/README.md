[**textmode-tooling v0.0.0**](../../README.md)

***

[textmode-tooling](../../README.md) / @textmode/release

# @textmode/release

<div align="center">

<img alt="@textmode/release — release textmode from one command" src="../../_media/readme-og-3.png" />

| [![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/) [![semantic-release](https://img.shields.io/badge/semantic--release-494949?logo=semanticrelease&logoColor=white)](https://semantic-release.gitbook.io/) | [![docs](https://img.shields.io/badge/docs-vitepress-646cff?logo=vitepress&logoColor=white)](https://code.textmode.art/) [![Discord](https://img.shields.io/discord/1357070706181017691?color=5865F2&label=Discord&logo=discord&logoColor=white)](https://discord.gg/sjrw8QXNks) | [![ko-fi](https://shields.io/badge/ko--fi-donate-ff5f5f?logo=ko-fi)](https://ko-fi.com/V7V8JG2FY) [![GitHub-sponsors](https://img.shields.io/badge/sponsor-30363D?logo=GitHub-Sponsors&logoColor=#EA4AAA)](https://github.com/sponsors/humanbydefinition) |
| :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |

</div>

`@textmode/release` owns release automation and managed Git hooks for the [`textmode.js`](https://github.com/humanbydefinition/textmode.js) ecosystem. It bundles [semantic-release](https://semantic-release.gitbook.io/), [commitlint](https://commitlint.js.org/), and [lint-staged](https://github.com/lint-staged/lint-staged) behind one `textmode-release` command, so consumers no longer install or configure the engines themselves.

Use it to release every package the same way and install the same managed Git hooks without repeating dependencies or config files. Consumers compose whole-project workflows such as `check`, `build`, and `prepack` explicitly in their own package scripts.

## Features

- **One package, multiple engines** - semantic-release and its plugins, commitlint, and lint-staged are implementation dependencies, not peer dependencies. Consumers install only `@textmode/release`.
- **Managed Git hooks** - `textmode-release hooks` installs commitlint, lint-staged, and push-guard hooks directly into Git's hooks directory, invoking the engines from the package itself.
- **pnpm-safe staged formatting** - The `pre-commit` hook formats staged files through an internal `format-staged` command, so it works without `textmode-lint` being exposed at the consumer root.

## Installation

```bash
npm install -D @textmode/release
```

No engine dependencies are required.

## Usage

Conventional projects delegate their release and hooks to the command:

```json
{
	"scripts": {
		"prepare": "textmode-release hooks",
		"release": "textmode-release release"
	}
}
```

- `hooks` installs the managed Git hooks.
- `release` runs semantic-release with the shared release config.

Projects keep their domain scripts visible and compose them locally. A typical
library's `check` script runs formatting, linting, type checking, documentation,
tests, build, and declaration verification in the order required by that
repository. Its `prepack` script runs the local build and declaration
verification.

## Commands

```text
textmode-release release [args...]
textmode-release hooks
```

Every argument after `release` is forwarded to semantic-release, so
`textmode-release release --dry-run` works without special handling.

Every command accepts `--cwd <directory>`, `--help`, and `--version`. Exit
status `0` means success, `1` means an engine reported a problem, and `2` means
the invocation was invalid.

The managed pre-commit hook also invokes the internal `format-staged` command.
It is an implementation detail of the hook interface, not a project workflow.

## Configuration

### Release

`textmode-release release` runs semantic-release with the shared config, which:

- publishes stable releases on `main` and prereleases on `beta`;
- derives release types from Conventional Commits;
- updates package metadata, builds via the `build` script, then publishes;
- creates the GitHub release as a **private draft** by default and attaches
  JavaScript bundle assets derived from the package `exports`;
- leaves publishing the drafted release to a maintainer in the GitHub UI.

Projects keep a `build` script that produces the publishable bundles (e.g.
`textmode-build build`).

### GitHub release mode

The GitHub release is created as a private draft by default. A project that
wants the release published immediately opts out through a
`textmodeRelease.githubRelease` field in its own `package.json`:

```jsonc
{
	"textmodeRelease": {
		"githubRelease": "draft" // default; created as a private draft
	}
}
```

```jsonc
{
	"textmodeRelease": {
		"githubRelease": "direct" // published immediately
	}
}
```

The `draft` mode still uploads the bundle assets to the release, and drafts
created from the `beta` branch keep their prerelease flag when published.
Unknown values fall back to `draft` with a warning. The plugin's `addChannel`
step (promoting an already-released version to another channel) is unaffected
and publishes directly.

### Git hooks

`textmode-release hooks` installs:

| Hook | Behavior |
| --- | --- |
| `commit-msg` | Validates the message with the shared commitlint config |
| `pre-commit` | Runs the shared lint-staged config (formats staged files with `textmode-release format-staged`) |
| `pre-push` | Blocks direct pushes to `dev`, `beta`, and `main` |

### commitlint

The shared rules ship at `@textmode/release/commitlint` (a `.cjs` config file)
and extend `@commitlint/config-conventional`.

### lint-staged

The shared config ships at `@textmode/release/lint-staged` (a `.cjs` config
file) and formats staged files through `textmode-release format-staged`, which
resolves the `textmode-lint` binary from this package's own dependency graph.

## Related packages

`@textmode/lint` remains an implementation dependency because the managed
`pre-commit` hook formats staged files through it:

| Package | Relationship |
| --- | --- |
| [`@textmode/lint`](https://github.com/textmode-art/tooling/tree/main/packages/lint) | Powers `textmode-release format-staged` for the lint-staged hook |

## License

The `@textmode/release` package is licensed under the [MIT License](https://github.com/textmode-art/tooling/blob/main/LICENSE).

## Acknowledgements

- **[semantic-release](https://semantic-release.gitbook.io/)**
  - The release engine behind `textmode-release release`.
  - License: [MIT](https://github.com/semantic-release/semantic-release/blob/master/LICENSE).
- **[commitlint](https://commitlint.js.org/)**
  - The commit message linter used by the `commit-msg` hook.
  - License: [MIT](https://github.com/conventional-changelog/commitlint/blob/master/LICENSE).
- **[lint-staged](https://github.com/lint-staged/lint-staged)**
  - The staged-file runner used by the `pre-commit` hook.
  - License: [MIT](https://github.com/lint-staged/lint-staged/blob/master/LICENSE).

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
