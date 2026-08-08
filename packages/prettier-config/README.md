# @textmode/prettier-config

<div align="center">

<img alt="@textmode/prettier-config — format textmode prettier" src=".github/assets/readme-og.png" />

| [![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript) [![Prettier](https://img.shields.io/badge/Prettier-F7B93E?logo=prettier&logoColor=black)](https://prettier.io/) | [![docs](https://img.shields.io/badge/docs-vitepress-646cff?logo=vitepress&logoColor=white)](https://code.textmode.art/) [![Discord](https://img.shields.io/discord/1357070706181017691?color=5865F2&label=Discord&logo=discord&logoColor=white)](https://discord.gg/sjrw8QXNks) | [![ko-fi](https://shields.io/badge/ko--fi-donate-ff5f5f?logo=ko-fi)](https://ko-fi.com/V7V8JG2FY) [![GitHub-sponsors](https://img.shields.io/badge/sponsor-30363D?logo=GitHub-Sponsors&logoColor=#EA4AAA)](https://github.com/sponsors/humanbydefinition) |
| :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |

</div>

`@textmode/prettier-config` is a shared [Prettier](https://prettier.io/) configuration for the [`textmode.js`](https://github.com/humanbydefinition/textmode.js) ecosystem. It defines a single formatting baseline used across textmode.js libraries, add-ons, apps, and tooling, so every repository formats code the same way without copying a `.prettierrc` file.

Use it as the default for every package, extending it locally only where a project genuinely needs a different rule.

## Features

- **Shared baseline** - One formatting policy across every textmode.js repository.
- **Single source of truth** - One config instead of copied `.prettierrc` files.
- **Plain configuration** - A standard Prettier options object with no plugins or runtime dependencies.
- **Easy to extend** - Compose with project-specific overrides using a plain object spread.

## Options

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

`@textmode/prettier-config` requires [Prettier](https://prettier.io/) 3 or newer as a peer dependency.

## Usage

Reference the package directly from `package.json`:

```json
{
	"prettier": "@textmode/prettier-config"
}
```

Or re-export it from a `prettier.config.js`:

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

The config keeps formatting options language-agnostic and enables no plugins.
Keep local overrides small so project-specific formatting does not drift from
the ecosystem baseline.

## License

The `@textmode/prettier-config` package is licensed under the [CC0 1.0 Universal](./LICENSE).
