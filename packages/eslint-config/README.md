# @textmode/eslint-config

<div align="center">

<img alt="@textmode/eslint-config — lint textmode consistently" src=".github/assets/readme-og.png" />

| [![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript) [![ESLint](https://img.shields.io/badge/ESLint-4B32C3?logo=eslint&logoColor=white)](https://eslint.org/) | [![docs](https://img.shields.io/badge/docs-vitepress-646cff?logo=vitepress&logoColor=white)](https://code.textmode.art/) [![Discord](https://img.shields.io/discord/1357070706181017691?color=5865F2&label=Discord&logo=discord&logoColor=white)](https://discord.gg/sjrw8QXNks) | [![ko-fi](https://shields.io/badge/ko--fi-donate-ff5f5f?logo=ko-fi)](https://ko-fi.com/V7V8JG2FY) [![GitHub-sponsors](https://img.shields.io/badge/sponsor-30363D?logo=GitHub-Sponsors&logoColor=#EA4AAA)](https://github.com/sponsors/humanbydefinition) |
| :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |

</div>

Shared ESLint flat configuration for textmode.js libraries.

This package provides the baseline lint rules used by browser-oriented
TypeScript and JavaScript source in the textmode.js ecosystem.

## Installation

```bash
npm install -D @textmode/eslint-config eslint
```

## Usage

Reference this package directly in a lint script without a project-level config file:

```json
{
	"scripts": {
		"lint": "eslint --config ./node_modules/@textmode/eslint-config/index.js src"
	}
}
```

For package-specific overrides, create an `eslint.config.js` and compose with `defineConfig()`:

```javascript
// eslint.config.js
import { defineConfig } from 'eslint/config';
import textmodeEslintConfig from '@textmode/eslint-config';

export default defineConfig(textmodeEslintConfig, {
	files: ['tests/**/*.{ts,js}'],
	rules: {
		'jsdoc/require-description': 'off',
	},
});
```

## What It Includes

- Ignores `dist`, `node_modules`, `coverage`, `docs`, and `api`.
- Applies to `src/**/*.{ts,js}`.
- Extends `@eslint/js` recommended rules.
- Extends `typescript-eslint` recommended rules.
- Extends `eslint-plugin-jsdoc` recommended TypeScript rules.
- Uses browser globals.
- Tunes JSDoc requirements for public API documentation work.
- Warns on unused variables and explicit `any`.

## Notes

The config intentionally targets source files. Test files, build scripts, Node
scripts, and generated documentation can add their own overrides in the
consuming repository.

## License

The `@textmode/eslint-config` package is licensed under the [CC0 1.0 Universal](./LICENSE).
