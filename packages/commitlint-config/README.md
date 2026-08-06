# @textmode/commitlint-config

<div align="center">

<img alt="@textmode/commitlint-config — keep textmode commits clean" src=".github/assets/readme-og.png" />

| [![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript) [![commitlint](https://img.shields.io/badge/commitlint-4D4D4D?logo=commitlint&logoColor=white)](https://commitlint.js.org/) | [![docs](https://img.shields.io/badge/docs-vitepress-646cff?logo=vitepress&logoColor=white)](https://code.textmode.art/) [![Discord](https://img.shields.io/discord/1357070706181017691?color=5865F2&label=Discord&logo=discord&logoColor=white)](https://discord.gg/sjrw8QXNks) | [![ko-fi](https://shields.io/badge/ko--fi-donate-ff5f5f?logo=ko-fi)](https://ko-fi.com/V7V8JG2FY) [![GitHub-sponsors](https://img.shields.io/badge/sponsor-30363D?logo=GitHub-Sponsors&logoColor=#EA4AAA)](https://github.com/sponsors/humanbydefinition) |
| :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |

</div>

`@textmode/commitlint-config` is a shared [commitlint](https://commitlint.js.org/) configuration for the [`textmode.js`](https://github.com/humanbydefinition/textmode.js) ecosystem. It keeps [Conventional Commits](https://www.conventionalcommits.org/) types consistent across textmode.js libraries while leaving subject wording flexible enough for creative project names, sketches, and release notes.

Use it to enforce one commit convention across every repository, then let `@textmode/release-config` translate those commits into the right release types.

## Features

- **Conventional Commit baseline** - Extends `@commitlint/config-conventional`.
- **Ecosystem commit types** - Allows `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, and `revert`.
- **Flexible subject casing** - Disables `subject-case` so titles can keep library names and prose casing.
- **100-character headers** - Enforces the ecosystem commit header limit.

## Installation

```bash
npm install -D @textmode/commitlint-config @commitlint/cli
```

## Usage

```json
{
	"commitlint": {
		"extends": ["@textmode/commitlint-config"]
	}
}
```

The `install-git-hooks` binary from [`@textmode/tooling-scripts`](../tooling-scripts/README.md) installs a managed
`commit-msg` hook that runs commitlint automatically; no manual hook wiring is needed.

## Related packages

`@textmode/commitlint-config` works with the following textmode-tooling packages:

| Package                                                     | Relationship                                                  |
| ----------------------------------------------------------- | ------------------------------------------------------------- |
| [`@textmode/tooling-scripts`](../tooling-scripts/README.md) | `install-git-hooks` installs the managed `commit-msg` hook    |
| [`@textmode/release-config`](../release-config/README.md)   | Release types follow the same Conventional Commit conventions |

## Notes

Commitlint validates commit shape. Release behavior is still controlled by each
package's semantic-release configuration, such as [`@textmode/release-config`](../release-config/README.md).

## Next steps

- **[Read the tooling overview](../../README.md)** for the workspace conventions.
- **[Browse all packages](../README.md)** to find related tooling.
- **[Visit code.textmode.art](https://code.textmode.art/)** for the ecosystem documentation.

## License

The `@textmode/commitlint-config` package is licensed under the [CC0 1.0 Universal](./LICENSE).
