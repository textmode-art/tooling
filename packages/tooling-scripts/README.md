# @textmode/tooling-scripts

<div align="center">

<img alt="@textmode/tooling-scripts — automate textmode repos" src=".github/assets/readme-og.png" />

| [![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/) | [![docs](https://img.shields.io/badge/docs-vitepress-646cff?logo=vitepress&logoColor=white)](https://code.textmode.art/) [![Discord](https://img.shields.io/discord/1357070706181017691?color=5865F2&label=Discord&logo=discord&logoColor=white)](https://discord.gg/sjrw8QXNks) | [![ko-fi](https://shields.io/badge/ko--fi-donate-ff5f5f?logo=ko-fi)](https://ko-fi.com/V7V8JG2FY) [![GitHub-sponsors](https://img.shields.io/badge/sponsor-30363D?logo=GitHub-Sponsors&logoColor=#EA4AAA)](https://github.com/sponsors/humanbydefinition) |
| :------------------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |

</div>

`@textmode/tooling-scripts` is a collection of shared repository maintenance scripts for the [`textmode.js`](https://github.com/humanbydefinition/textmode.js) ecosystem. It owns Git hook installation and shared project workflow orchestration.

Use it to give every repository the same hooks and the same `check`/`prepack` workflow without copying scripts between projects.

## Features

- **Managed Git hooks** - `install-git-hooks` installs shared hooks directly into Git's hooks directory.
- **Project workflow orchestration** - `textmode-project` runs the standard consumer `check` and `prepack` script workflows.
- **Runtime contract validation** - `check` verifies the Node 24 runtime contract before running the workflow.

## Installation

```bash
npm install -D @textmode/tooling-scripts
```

## Usage

Consumer packages expose named leaf scripts and delegate their common workflows here:

```json
{
	"check": "textmode-project check",
	"prepack": "textmode-project prepack"
}
```

`check` first validates the repository's Node 24 runtime contract, then runs
`format:check`, `lint`, `lint:markdown`, `typecheck`, `docs:check`, `test`,
`build`, and `types:verify` in that order. `prepack` runs `build` and
`types:verify`.

## Related packages

`@textmode/tooling-scripts` orchestrates the following textmode-tooling packages:

| Package                                                             | Relationship                                             |
| ------------------------------------------------------------------- | -------------------------------------------------------- |
| [`@textmode/eslint-config`](../eslint-config/README.md)             | Powers the `lint` workflow step                          |
| [`@textmode/markdownlint-config`](../markdownlint-config/README.md) | Powers the `lint:markdown` workflow step                 |
| [`@textmode/prettier-config`](../prettier-config/README.md)         | Powers the `format:check` workflow step                  |
| [`@textmode/docs`](../docs/README.md)                               | Powers the `docs:check` workflow step                    |
| [`@textmode/tsconfig`](../tsconfig/README.md)                       | Powers the `typecheck` and `types:verify` workflow steps |
| [`@textmode/vitest-config`](../vitest-config/README.md)             | Powers the `test` workflow step                          |
| [`@textmode/vite-config`](../vite-config/README.md)                 | Powers the `build` workflow step                         |

## Binaries

| Binary              | Purpose                                                           |
| ------------------- | ----------------------------------------------------------------- |
| `install-git-hooks` | Installs shared hooks directly into Git's hooks directory         |
| `textmode-project`  | Runs the standard consumer `check` and `prepack` script workflows |

## Migration from shared Prettier ignores

`@textmode/tooling-scripts/prettierignore` is no longer published. Keep shared
formatting options in [`@textmode/prettier-config`](../prettier-config/README.md) and put each repository's
format exclusions in its root `.prettierignore`. [Prettier](https://prettier.io/) discovers that file
automatically for both CLI and editor use.

## Next steps

- **[Read the tooling overview](../../README.md)** for the workspace conventions.
- **[Browse all packages](../README.md)** to find related tooling.
- **[Visit code.textmode.art](https://code.textmode.art/)** for the ecosystem documentation.

## License

The `@textmode/tooling-scripts` package is licensed under the [CC0 1.0 Universal](./LICENSE).
