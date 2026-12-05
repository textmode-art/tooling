[**textmode-tooling v0.0.0**](../../README.md)

***

[textmode-tooling](../../README.md) / @textmode/lint

# @textmode/lint

<div align="center">

<img alt="@textmode/lint — lint textmode everywhere" src="../../_media/readme-og-2.png" />

| [![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/) [![ESLint](https://img.shields.io/badge/ESLint-4B32C3?logo=eslint&logoColor=white)](https://eslint.org/) [![Prettier](https://img.shields.io/badge/Prettier-F7B93E?logo=prettier&logoColor=black)](https://prettier.io/) [![markdownlint](https://img.shields.io/badge/markdownlint-000000?logo=markdownlint&logoColor=white)](https://github.com/DavidAnson/markdownlint) | [![docs](https://img.shields.io/badge/docs-vitepress-646cff?logo=vitepress&logoColor=white)](https://code.textmode.art/) [![Discord](https://img.shields.io/discord/1357070706181017691?color=5865F2&label=Discord&logo=discord&logoColor=white)](https://discord.gg/sjrw8QXNks) | [![ko-fi](https://shields.io/badge/ko--fi-donate-ff5f5f?logo=ko-fi)](https://ko-fi.com/V7V8JG2FY) [![GitHub-sponsors](https://img.shields.io/badge/sponsor-30363D?logo=GitHub-Sponsors&logoColor=#EA4AAA)](https://github.com/sponsors/humanbydefinition) |
| :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |

</div>

`@textmode/lint` owns linting and formatting for the [`textmode.js`](https://github.com/humanbydefinition/textmode.js) ecosystem. It bundles the [ESLint](https://eslint.org/) flat config, [Prettier](https://prettier.io/) options, and [markdownlint-cli2](https://github.com/DavidAnson/markdownlint-cli2) rules behind one `textmode-lint` command, so consumers no longer install or configure the engines themselves.

Use it to give every repository the same lint and format behavior without repeating engine dependencies, config files, or ignore rules.

## Features

- **One package, three engines** - ESLint, Prettier, and markdownlint-cli2 are implementation dependencies, not peer dependencies. Consumers install only `@textmode/lint`.
- **One command** - `textmode-lint lint`, `format`, `format:check`, `lint:markdown`, and `check` cover the whole surface.
- **Zero config** - Conventional projects need no ESLint, Prettier, or markdownlint configuration. The shared configs ship in the package.
- **Zero ignore duplication** - A shared `.prettierignore` baseline ships with the package and is used only when a project has no `.prettierignore` of its own.

## Installation

```bash
npm install -D @textmode/lint
```

No engine dependencies are required.

## Usage

Conventional projects need no configuration. Create `eslint.config.js` at the project root only so editors and tools can resolve the shared flat config:

```js
export { default } from '@textmode/lint';
```

Then delegate the standard scripts:

```json
{
	"scripts": {
		"format": "textmode-lint format",
		"format:check": "textmode-lint format:check",
		"lint": "textmode-lint lint",
		"lint:markdown": "textmode-lint lint:markdown",
		"lint:markdown:fix": "textmode-lint lint:markdown --fix"
	}
}
```

## Commands

```text
textmode-lint lint [targets...]
textmode-lint format [targets...]
textmode-lint format:check [targets...]
textmode-lint lint:markdown [--fix]
textmode-lint check
```

- `lint` runs ESLint with the shared flat config (default target `.`).
- `format` formats files in place with Prettier (default target `.`).
- `format:check` verifies formatting without writing.
- `lint:markdown` lints Markdown with markdownlint-cli2.
- `check` runs `format:check`, `lint`, and `lint:markdown` in order and stops at the first failure.

Every argument after the command is forwarded to the underlying engine, so
`textmode-lint lint --fix`, `textmode-lint lint src tests`, and
`textmode-lint lint:markdown --fix` work without special handling.

Every command accepts `--cwd <directory>`, `--help`, and `--version`. Exit
status `0` means success, `1` means the engine reported a problem, and `2`
means the invocation was invalid.

## Configuration

### ESLint

Re-export the shared flat config from `eslint.config.js`:

```js
export { default } from '@textmode/lint';
```

To extend the shared config, compose it into a local flat config array:

```js
import shared from '@textmode/lint';

export default [
	...shared,
	{
		rules: {
			'@typescript-eslint/no-explicit-any': 'off',
		},
	},
];
```

### Prettier

The CLI uses the shared Prettier options and a shared `.prettierignore`
baseline (Markdown and shader files). If a project has its own
`.prettierignore`, Prettier uses it instead.

For editor integration, point the `prettier` key at the shared options:

```json
{
	"prettier": "@textmode/lint/prettier"
}
```

### markdownlint

The CLI uses the shared markdownlint-cli2 config (`globs`, `ignores`, rules,
and formatter). A project can override or extend it with its own
`.markdownlint-cli2.jsonc` at the root, which merges with the shared config:

```jsonc
{
	"ignores": ["examples/**/*.md", ".agents/**"],
}
```

## Related packages

`@textmode/lint` works with the following textmode-tooling packages:

| Package | Relationship |
| --- | --- |
| [`@textmode/release`](https://github.com/textmode-art/tooling/tree/main/packages/release) | `textmode-release format-staged` uses `@textmode/lint` for the shared `pre-commit` hook |
| [`@textmode/tsconfig`](https://github.com/textmode-art/tooling/tree/main/packages/tsconfig) | Consumers commonly run type checks alongside lint checks in local package scripts |

## License

The `@textmode/lint` package is licensed under the [MIT License](https://github.com/textmode-art/tooling/blob/main/LICENSE).

## Acknowledgements

- **[ESLint](https://eslint.org/)**
  - The linter behind `textmode-lint lint`.
  - License: [MIT](https://github.com/eslint/eslint/blob/main/LICENSE).
- **[Prettier](https://prettier.io/)**
  - The formatter behind `textmode-lint format` and `format:check`.
  - License: [MIT](https://github.com/prettier/prettier/blob/main/LICENSE).
- **[markdownlint-cli2](https://github.com/DavidAnson/markdownlint-cli2)**
  - The Markdown linter behind `textmode-lint lint:markdown`.
  - License: [MIT](https://github.com/DavidAnson/markdownlint-cli2/blob/main/LICENSE).

Shared ESLint flat configurations for the `textmode.js` ecosystem.

## Interfaces

| Interface | Description |
| ------ | ------ |
| [CreateLintConfigOptions](interfaces/CreateLintConfigOptions.md) | Configuration options for [createLintConfig](functions/createLintConfig.md). |

## Type Aliases

| Type Alias | Description |
| ------ | ------ |
| [LintEnvironment](type-aliases/LintEnvironment.md) | Target runtime environment for [createLintConfig](functions/createLintConfig.md). |

## Variables

| Variable | Description |
| ------ | ------ |
| [default](variables/default.md) | Default ESLint flat configuration for `textmode.js` browser libraries. |

## Functions

| Function | Description |
| ------ | ------ |
| [createLintConfig](functions/createLintConfig.md) | Create a composed ESLint flat configuration for browser libraries or Node.js tooling. |
