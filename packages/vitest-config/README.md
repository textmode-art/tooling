# @textmode/vitest-config

<div align="center">

<img alt="@textmode/vitest-config — test textmode thoroughly" src=".github/assets/readme-og.png" />

| [![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript) [![Vitest](https://img.shields.io/badge/Vitest-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev/) | [![docs](https://img.shields.io/badge/docs-vitepress-646cff?logo=vitepress&logoColor=white)](https://code.textmode.art/) [![Discord](https://img.shields.io/discord/1357070706181017691?color=5865F2&label=Discord&logo=discord&logoColor=white)](https://discord.gg/sjrw8QXNks) | [![ko-fi](https://shields.io/badge/ko--fi-donate-ff5f5f?logo=ko-fi)](https://ko-fi.com/V7V8JG2FY) [![GitHub-sponsors](https://img.shields.io/badge/sponsor-30363D?logo=GitHub-Sponsors&logoColor=#EA4AAA)](https://github.com/sponsors/humanbydefinition) |
| :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |

</div>

`@textmode/vitest-config` is a shared [Vitest](https://vitest.dev/) workspace helper for [`textmode.js`](https://github.com/humanbydefinition/textmode.js) packages. It centralizes the common Vitest setup used by textmode.js libraries: [jsdom](https://github.com/jsdom/jsdom), globals, coverage wiring, project composition, [Vite](https://vitejs.dev/) plugins, setup files, and the `@` source alias.

Use it to give every package the same test baseline while keeping test globs, coverage thresholds, and package-specific aliases in the consuming project.

## Features

- **Shared defaults** - `jsdom` environment, globals enabled, `@` alias pointing to `src`.
- **Project composition** - Child project configs wrapped with shared defaults.
- **Coverage wiring** - Coverage options flow through to `test.coverage`.
- **Plugin composition** - Vite plugins are applied to the workspace config.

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

## Related packages

`@textmode/vitest-config` works with the following textmode-tooling packages:

| Package                                             | Relationship                                   |
| --------------------------------------------------- | ---------------------------------------------- |
| [`@textmode/tsconfig`](../tsconfig/README.md)       | Tests run against the shared TypeScript policy |
| [`@textmode/vite-config`](../vite-config/README.md) | Reuses the same Vite plugin wiring             |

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

## Next steps

- **[Read the tooling overview](../../README.md)** for the workspace conventions.
- **[Browse all packages](../README.md)** to find related tooling.
- **[Visit code.textmode.art](https://code.textmode.art/)** for the ecosystem documentation.

## License

The `@textmode/vitest-config` package is licensed under the [CC0 1.0 Universal](./LICENSE).
