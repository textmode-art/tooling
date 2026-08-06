# @textmode/release-config

<div align="center">

<img alt="@textmode/release-config — release textmode repeatably" src=".github/assets/readme-og.png" />

| [![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript) [![semantic-release](https://img.shields.io/badge/semantic--release-494949?logo=semanticrelease&logoColor=white)](https://semantic-release.gitbook.io/) | [![docs](https://img.shields.io/badge/docs-vitepress-646cff?logo=vitepress&logoColor=white)](https://code.textmode.art/) [![Discord](https://img.shields.io/discord/1357070706181017691?color=5865F2&label=Discord&logo=discord&logoColor=white)](https://discord.gg/sjrw8QXNks) | [![ko-fi](https://shields.io/badge/ko--fi-donate-ff5f5f?logo=ko-fi)](https://ko-fi.com/V7V8JG2FY) [![GitHub-sponsors](https://img.shields.io/badge/sponsor-30363D?logo=GitHub-Sponsors&logoColor=#EA4AAA)](https://github.com/sponsors/humanbydefinition) |
| :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |

</div>

`@textmode/release-config` is a shared [semantic-release](https://github.com/semantic-release/semantic-release) configuration for the [`textmode.js`](https://github.com/humanbydefinition/textmode.js) ecosystem. It keeps release behavior consistent across textmode.js libraries while still letting each package decide which built files belong on its GitHub release.

Use it to release every package the same way: derive the next version from [Conventional Commits](https://www.conventionalcommits.org/), build before publish, and attach the package's own built assets to the release.

## Features

- **Consistent release flow** - `main` publishes stable releases, `beta` publishes prereleases.
- **Conventional Commit driving** - Commit types drive release type; `docs`, `style`, `test`, and `chore` commits do not publish releases; breaking changes publish major releases.
- **Build-before-publish** - Updates package metadata, runs `npm run build`, then publishes the built package.
- **Export-derived assets** - GitHub release assets come from JavaScript entries in the package's `exports` field.
- **Automated metadata commits** - `@semantic-release/git` commits updated `package.json` and `package-lock.json` back to the release branch.

## Installation

```bash
npm install -D @textmode/release-config semantic-release
```

## Usage

```json
{
	"release": {
		"extends": "@textmode/release-config"
	}
}
```

The shared config derives GitHub release assets from JavaScript entries in the
package's `exports` field.

## Related packages

`@textmode/release-config` works with the following textmode-tooling packages:

| Package                                                         | Relationship                                                     |
| --------------------------------------------------------------- | ---------------------------------------------------------------- |
| [`@textmode/tooling-scripts`](../tooling-scripts/README.md)     | `textmode-project prepack` runs the build the release flow needs |
| [`@textmode/commitlint-config`](../commitlint-config/README.md) | Conventional Commit types that drive the release versions        |

The config expects a package-level `build` script. Keep publishable JavaScript
bundle paths in `exports` instead of forking the shared release flow.

## Release flow

The config intentionally runs `@semantic-release/npm` twice:

1. First with `npmPublish: false`, so semantic-release updates package metadata
   before the build.
2. Then `@semantic-release/exec` runs `npm run build`.
3. Finally with `npmPublish: true`, so the built package is published.

`@semantic-release/git` commits updated `package.json` and `package-lock.json`
metadata back to the release branch.

## API

| Export                  | Purpose                                                      |
| ----------------------- | ------------------------------------------------------------ |
| `default`               | Ready-to-use release config with assets derived from exports |
| `createReleaseConfig()` | Builds a release config with optional explicit GitHub assets |

## Next steps

- **[Read the tooling overview](../../README.md)** for the workspace conventions.
- **[Browse all packages](../README.md)** to find related tooling.
- **[Visit code.textmode.art](https://code.textmode.art/)** for the ecosystem documentation.

## License

The `@textmode/release-config` package is licensed under the [CC0 1.0 Universal](./LICENSE).

## Acknowledgements

- **[semantic-release](https://github.com/semantic-release/semantic-release)** - The release automation this configuration orchestrates. License: [MIT License](https://github.com/semantic-release/semantic-release/blob/master/LICENSE).
- **[@semantic-release/\* plugins](https://github.com/semantic-release)** - `commit-analyzer`, `exec`, `git`, `github`, `npm`, and `release-notes-generator` power the shared flow. License: [MIT License](https://github.com/semantic-release/semantic-release/blob/master/LICENSE).
