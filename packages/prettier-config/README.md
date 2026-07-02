# @textmode/prettier-config

Shared Prettier configuration for the textmode.js ecosystem.

This package keeps formatting consistent across textmode.js libraries without
copying the same `.prettierrc` file between repositories.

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

## What It Includes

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

## Notes

The config mirrors the formatting used by `textmode.js` and
`textmode.synth.js`. Keep local overrides small so project-specific formatting
does not drift from the ecosystem defaults.
