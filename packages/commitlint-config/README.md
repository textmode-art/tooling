# @textmode/commitlint-config

<div align="center">

<img alt="@textmode/commitlint-config — keep textmode commits clean" src=".github/assets/readme-og.png" />

| [![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript) [![commitlint](https://img.shields.io/badge/commitlint-4D4D4D?logo=commitlint&logoColor=white)](https://commitlint.js.org/) | [![docs](https://img.shields.io/badge/docs-vitepress-646cff?logo=vitepress&logoColor=white)](https://code.textmode.art/) [![Discord](https://img.shields.io/discord/1357070706181017691?color=5865F2&label=Discord&logo=discord&logoColor=white)](https://discord.gg/sjrw8QXNks) | [![ko-fi](https://shields.io/badge/ko--fi-donate-ff5f5f?logo=ko-fi)](https://ko-fi.com/V7V8JG2FY) [![GitHub-sponsors](https://img.shields.io/badge/sponsor-30363D?logo=GitHub-Sponsors&logoColor=#EA4AAA)](https://github.com/sponsors/humanbydefinition) |
| :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |

</div>

Shared commitlint configuration for the textmode.js ecosystem.

This package keeps Conventional Commit types consistent across textmode.js
libraries while leaving subject wording flexible enough for creative project
names, sketches, and release notes.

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

The `install-git-hooks` binary from `@textmode/tooling-scripts` installs a managed
`commit-msg` hook that runs commitlint automatically; no manual hook wiring is needed.

## What It Includes

- Extends `@commitlint/config-conventional`.
- Allows the commit types used across textmode.js packages: `feat`, `fix`,
  `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, and
  `revert`.
- Disables `subject-case`, so titles can keep library names and prose casing.
- Enforces a `100` character commit header limit.

## Notes

Commitlint validates commit shape. Release behavior is still controlled by each
package's semantic-release configuration, such as `@textmode/release-config`.

## License

The `@textmode/commitlint-config` package is licensed under the [CC0 1.0 Universal](./LICENSE).
