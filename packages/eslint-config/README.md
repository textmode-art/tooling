# @textmode/eslint-config

<div align="center">

<img alt="@textmode/eslint-config — lint textmode consistently" src=".github/assets/readme-og.png" />

| [![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript) [![ESLint](https://img.shields.io/badge/ESLint-4B32C3?logo=eslint&logoColor=white)](https://eslint.org/) | [![docs](https://img.shields.io/badge/docs-vitepress-646cff?logo=vitepress&logoColor=white)](https://code.textmode.art/) [![Discord](https://img.shields.io/discord/1357070706181017691?color=5865F2&label=Discord&logo=discord&logoColor=white)](https://discord.gg/sjrw8QXNks) | [![ko-fi](https://shields.io/badge/ko--fi-donate-ff5f5f?logo=ko-fi)](https://ko-fi.com/V7V8JG2FY) [![GitHub-sponsors](https://img.shields.io/badge/sponsor-30363D?logo=GitHub-Sponsors&logoColor=#EA4AAA)](https://github.com/sponsors/humanbydefinition) |
| :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |

</div>

`@textmode/eslint-config` is a shared [ESLint](https://eslint.org/) flat configuration for [`textmode.js`](https://github.com/humanbydefinition/textmode.js) libraries. It provides the baseline lint rules used by browser-oriented [TypeScript](https://www.typescriptlang.org/) and [JavaScript](https://developer.mozilla.org/en-US/docs/Web/JavaScript) source in the textmode.js ecosystem.

Use it to give every library the same lint baseline without maintaining a per-repository rule set, then add package-specific overrides only where a project genuinely differs.

## Features

- **Source-only scope** - Applies to `src/**/*.{ts,js}` and ignores `dist`, `node_modules`, `coverage`, `docs`, and `api`.
- **Recommended rule stacks** - Extends `@eslint/js`, `typescript-eslint`, and `eslint-plugin-jsdoc` recommended rules.
- **Browser environment** - Uses browser globals for client code.
- **API-docs awareness** - Tunes JSDoc requirements for public API documentation work.
- **Practical defaults** - Warns on unused variables and explicit `any`.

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

## Related packages

`@textmode/eslint-config` works with the following textmode-tooling packages:

| Package                                       | Relationship                                             |
| --------------------------------------------- | -------------------------------------------------------- |
| [`@textmode/tsconfig`](../tsconfig/README.md) | Type-aware rules align with the shared TypeScript policy |

## Notes

The config intentionally targets source files. Test files, build scripts, Node
scripts, and generated documentation can add their own overrides in the
consuming repository.

## Next steps

- **[Read the tooling overview](../../README.md)** for the workspace conventions.
- **[Browse all packages](../README.md)** to find related tooling.
- **[Visit code.textmode.art](https://code.textmode.art/)** for the ecosystem documentation.

## License

The `@textmode/eslint-config` package is licensed under the [CC0 1.0 Universal](./LICENSE).

## Acknowledgements

- **[`typescript-eslint`](https://typescript-eslint.io/)** - Recommended TypeScript lint rules used by this configuration. License: [MIT License](https://github.com/typescript-eslint/typescript-eslint/blob/main/LICENSE).
- **[`eslint-plugin-jsdoc`](https://github.com/gajus/eslint-plugin-jsdoc)** - Recommended JSDoc rules and TypeScript support used by this configuration. License: [BSD-3-Clause](https://github.com/gajus/eslint-plugin-jsdoc/blob/main/LICENSE).
