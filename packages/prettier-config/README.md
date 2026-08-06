# @textmode/prettier-config

<div align="center">

<img alt="@textmode/prettier-config — format textmode prettier" src=".github/assets/readme-og.png" />

| [![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript) [![Prettier](https://img.shields.io/badge/Prettier-F7B93E?logo=prettier&logoColor=black)](https://prettier.io/) | [![docs](https://img.shields.io/badge/docs-vitepress-646cff?logo=vitepress&logoColor=white)](https://code.textmode.art/) [![Discord](https://img.shields.io/discord/1357070706181017691?color=5865F2&label=Discord&logo=discord&logoColor=white)](https://discord.gg/sjrw8QXNks) | [![ko-fi](https://shields.io/badge/ko--fi-donate-ff5f5f?logo=ko-fi)](https://ko-fi.com/V7V8JG2FY) [![GitHub-sponsors](https://img.shields.io/badge/sponsor-30363D?logo=GitHub-Sponsors&logoColor=#EA4AAA)](https://github.com/sponsors/humanbydefinition) |
| :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |

</div>

`@textmode/prettier-config` is a shared [Prettier](https://prettier.io/) configuration for the [`textmode.js`](https://github.com/humanbydefinition/textmode.js) ecosystem. It keeps formatting consistent across textmode.js libraries without copying the same `.prettierrc` file between repositories.

Use it as the baseline for every package, extending it locally only where a project genuinely needs a different rule.

## Features

- **Ecosystem formatting** - Mirrors the formatting used by `textmode.js` and [`textmode.synth.js`](https://github.com/humanbydefinition/textmode.synth.js).
- **Single source of truth** - One shared config instead of copied `.prettierrc` files.
- **Small local diffs** - Overrides stay minimal so project formatting does not drift.

| Option           | Value    |
| ---------------- | -------- |
| `semi`           | `true`   |
| `singleQuote`    | `true`   |
| `tabWidth`       | `4`      |
| `useTabs`        | `true`   |
| `trailingComma`  | `es5`    |
| `printWidth`     | `120`    |
| `bracketSpacing` | `true`   |
| `arrowParens`    | `always` |
| `endOfLine`      | `lf`     |

## Installation

```bash
npm install -D @textmode/prettier-config prettier
```

## Usage

```javascript
// prettier.config.js
export { default } from '@textmode/prettier-config';
```

To extend the shared defaults, import the config and spread it into a local
configuration object:

```javascript
// prettier.config.js
import textmodePrettierConfig from '@textmode/prettier-config';

export default {
	...textmodePrettierConfig,
	overrides: [
		{
			files: '*.md',
			options: {
				proseWrap: 'always',
			},
		},
	],
};
```

## Related packages

`@textmode/prettier-config` has no dependencies on other `@textmode/*` packages.

## Notes

The config mirrors the formatting used by `textmode.js` and
`textmode.synth.js`. Keep local overrides small so project-specific formatting
does not drift from the ecosystem defaults.

## Next steps

- **[Read the tooling overview](../../README.md)** for the workspace conventions.
- **[Browse all packages](../README.md)** to find related tooling.
- **[Visit code.textmode.art](https://code.textmode.art/)** for the ecosystem documentation.

## License

The `@textmode/prettier-config` package is licensed under the [CC0 1.0 Universal](./LICENSE).
