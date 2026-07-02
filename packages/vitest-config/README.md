# @textmode/vitest-config

Shared Vitest workspace helper for textmode.js packages.

This package centralizes the common Vitest setup used by textmode.js libraries:
`jsdom`, globals, coverage wiring, project composition, Vite plugins, setup
files, and the `@` source alias.

## Installation

```bash
npm install -D @textmode/vitest-config vitest
```

## Usage

```javascript
// vitest.config.js
import { defineTextmodeProject } from '@textmode/vitest-config';

export default defineTextmodeProject({
	setupFiles: ['./tests/setup.ts'],
	projects: [
		{
			test: {
				name: 'unit',
				include: ['tests/unit/**/*.test.ts'],
			},
		},
	],
});
```

For a Node-only project inside the same workspace config, override the child
project environment:

```javascript
// vitest.config.js
import { defineTextmodeProject } from '@textmode/vitest-config';

export default defineTextmodeProject({
	projects: [
		{
			test: {
				name: 'node',
				environment: 'node',
				include: ['tests/node/**/*.test.ts'],
			},
		},
	],
});
```

## Options

| Option       | Purpose                                                       |
| ------------ | ------------------------------------------------------------- |
| `alias`      | Extra Vite resolve aliases merged after the default `@` alias |
| `coverage`   | Passed to `test.coverage`                                     |
| `plugins`    | Vite plugins                                                  |
| `projects`   | Vitest project configs wrapped with shared defaults           |
| `setupFiles` | Shared setup files applied to root and child projects         |

## Defaults

- `root` is `process.cwd()`.
- `test.environment` is `jsdom`.
- `test.globals` is `true`.
- `resolve.alias['@']` points to `<cwd>/src`.

## Notes

The helper is intentionally small. It does not guess test globs, coverage
thresholds, or package-specific aliases beyond `@`; those stay in the consuming
project.
