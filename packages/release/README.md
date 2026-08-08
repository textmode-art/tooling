# @textmode/release

<div align="center">

<img alt="@textmode/release — release textmode from one command" src=".github/assets/readme-og.png" />

| [![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript) [![semantic-release](https://img.shields.io/badge/semantic--release-494949?logo=semanticrelease&logoColor=white)](https://semantic-release.gitbook.io/) | [![docs](https://img.shields.io/badge/docs-vitepress-646cff?logo=vitepress&logoColor=white)](https://code.textmode.art/) [![Discord](https://img.shields.io/discord/1357070706181017691?color=5865F2&label=Discord&logo=discord&logoColor=white)](https://discord.gg/sjrw8QXNks) | [![ko-fi](https://shields.io/badge/ko--fi-donate-ff5f5f?logo=ko-fi)](https://ko-fi.com/V7V8JG2FY) [![GitHub-sponsors](https://img.shields.io/badge/sponsor-30363D?logo=GitHub-Sponsors&logoColor=#EA4AAA)](https://github.com/sponsors/humanbydefinition) |
| :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |

</div>

`@textmode/release` owns release, hooks, and project workflow orchestration for the [`textmode.js`](https://github.com/humanbydefinition/textmode.js) ecosystem. It bundles [semantic-release](https://semantic-release.gitbook.io/), [commitlint](https://commitlint.js.org/), and [lint-staged](https://github.com/lint-staged/lint-staged) behind one `textmode-release` command, so consumers no longer install or configure the engines themselves.

Use it to release every package the same way, install the same managed Git hooks, and run the same `check`/`prepack` workflows without repeating dependencies or config files.

## Features

- **One package, multiple engines** - semantic-release and its plugins, commitlint, and lint-staged are implementation dependencies, not peer dependencies. Consumers install only `@textmode/release`.
- **Managed Git hooks** - `textmode-release hooks` installs commitlint, lint-staged, and push-guard hooks directly into Git's hooks directory, invoking the engines from the package itself.
- **Project workflow orchestration** - `textmode-release check` and `prepack` run the domain CLIs (`textmode-lint`, `textmode-types`, `textmode-docs`, `textmode-build`) directly, so consumers do not need leaf scripts.
- **Runtime contract validation** - `check` verifies the Node 24 runtime contract before running the workflow.
- **Backward compatible behavior** - The release flow, commit rules, and hook behavior are identical to the previous `@textmode/release-config`, `@textmode/commitlint-config`, and `@textmode/tooling-scripts` packages.

## Installation

```bash
npm install -D @textmode/release
```

No engine dependencies are required.

## Usage

Conventional projects delegate their workflows to the command:

```json
{
	"scripts": {
		"check": "textmode-release check",
		"prepack": "textmode-release prepack",
		"prepare": "textmode-release hooks",
		"release": "textmode-release release"
	}
}
```

- `check` first validates the repository's Node 24 runtime contract, then runs
  `format:check`, `lint`, `lint:markdown`, `typecheck`, `docs:check`, `test`,
  `build`, and `types:verify` in that order using the domain CLIs directly.
- `prepack` runs `build` and `types:verify`.
- `hooks` installs the managed Git hooks.
- `release` runs semantic-release with the shared release config.

## Commands

```text
textmode-release release [args...]
textmode-release hooks
textmode-release check
textmode-release prepack
```

Every argument after `release` is forwarded to semantic-release, so
`textmode-release release --dry-run` works without special handling.

Every command accepts `--cwd <directory>`, `--help`, and `--version`. Exit
status `0` means success, `1` means a workflow or engine reported a problem, and
`2` means the invocation was invalid.

## Configuration

### Release

`textmode-release release` runs semantic-release with the shared config, which:

- publishes stable releases on `main` and prereleases on `beta`;
- derives release types from Conventional Commits;
- updates package metadata, builds via the `build` script, then publishes;
- attaches JavaScript bundle assets derived from the package `exports` to the GitHub release.

Projects keep a `build` script that produces the publishable bundles (e.g.
`textmode-build build`).

### Git hooks

`textmode-release hooks` installs:

| Hook | Behavior |
| --- | --- |
| `commit-msg` | Validates the message with the shared commitlint config |
| `pre-commit` | Runs the shared lint-staged config (formats staged files with `textmode-lint format`) |
| `pre-push` | Blocks direct pushes to `dev`, `beta`, and `main` |

### commitlint

The shared rules ship at `@textmode/release/commitlint` (a `.cjs` config file)
and extend `@commitlint/config-conventional`.

### lint-staged

The shared config ships at `@textmode/release/lint-staged` (a `.cjs` config
file) and formats staged files with `textmode-lint format`.

## Configuration ownership

- `@textmode/release` owns the semantic-release config, commitlint rules,
  lint-staged config, Git hooks, and command behavior.
- `package.json` owns only the package name, description, and the scripts that
  delegate to `textmode-release`.

Consumers should not declare `semantic-release`, `@commitlint/cli`,
`lint-staged`, or the former `@textmode/release-config`,
`@textmode/commitlint-config`, and `@textmode/tooling-scripts` packages.

## Deprecations

`@textmode/release` replaces `@textmode/release-config`,
`@textmode/commitlint-config`, and `@textmode/tooling-scripts`, which are
deprecated and removed from this workspace. Existing consumers should migrate
their scripts and Git hooks to `@textmode/release`; the older packages remain
published on npm for projects that have not migrated yet.

## Related packages

`@textmode/release` orchestrates the following textmode-tooling packages:

| Package                                                             | Relationship                                             |
| ------------------------------------------------------------------- | -------------------------------------------------------- |
| [`@textmode/lint`](../lint/README.md)                               | Powers the `format:check`, `lint`, and `lint:markdown` workflow steps and the lint-staged hook |
| [`@textmode/build`](../build/README.md)                             | Powers the `build` and `test` workflow steps             |
| [`@textmode/docs`](../docs/README.md)                               | Powers the `docs:check` workflow step                    |
| [`@textmode/tsconfig`](../tsconfig/README.md)                       | Powers the `typecheck` and `types:verify` workflow steps |

## License

The `@textmode/release` package is licensed under the [CC0 1.0 Universal](./LICENSE).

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
