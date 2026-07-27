# @textmode/eslint-config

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
