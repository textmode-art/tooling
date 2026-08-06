# @textmode/vite-config

<div align="center">

<img alt="@textmode/vite-config — build textmode libraries" src=".github/assets/readme-og.png" />

| [![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript) [![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/) | [![docs](https://img.shields.io/badge/docs-vitepress-646cff?logo=vitepress&logoColor=white)](https://code.textmode.art/) [![Discord](https://img.shields.io/discord/1357070706181017691?color=5865F2&label=Discord&logo=discord&logoColor=white)](https://discord.gg/sjrw8QXNks) | [![ko-fi](https://shields.io/badge/ko--fi-donate-ff5f5f?logo=ko-fi)](https://ko-fi.com/V7V8JG2FY) [![GitHub-sponsors](https://img.shields.io/badge/sponsor-30363D?logo=GitHub-Sponsors&logoColor=#EA4AAA)](https://github.com/sponsors/humanbydefinition) |
| :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |

</div>

`@textmode/vite-config` is a shared [Vite](https://vitejs.dev/) 8 library configuration for [`textmode.js`](https://github.com/humanbydefinition/textmode.js) packages. It derives the library entry, package alias, ESM and UMD filenames, version constant, and `textmode.js` externalization from the consumer's `package.json`, and validates those conventions before Vite starts building.

Use it to give every library the same build contract without hand-writing a per-package Vite config.

## Features

- **Derived library contract** - Reads entry, alias, filenames, version, and `textmode.js` externalization from `package.json`.
- **Owned build policies** - ESM/UMD output, tree-shaking safety, property mangling, minification, constants, and clean output are handled for you.
- **Composable plugins** - Consumer-specific Vite plugins remain composable.
- **Convention validation** - Invalid package contracts fail before Vite builds.

## Installation

```sh
npm install --save-dev @textmode/vite-config terser vite
```

Vite and Terser are peer dependencies so Vite can resolve the selected
minifier from the consumer project.

## Usage

```ts
import { defineTextmodeLibrary } from '@textmode/vite-config';

export default defineTextmodeLibrary({
	globalName: 'TextmodeFiglet',
});
```

Consumer-specific Vite plugins remain composable:

```ts
import { defineTextmodeLibrary } from '@textmode/vite-config';
import cssInjectedByJsPlugin from 'vite-plugin-css-injected-by-js';

export default defineTextmodeLibrary({
	globalName: 'TextmodeExport',
	plugins: [cssInjectedByJsPlugin()],
});
```

The default `root` is `process.cwd()`. Pass `root` only when a config is loaded
from outside the package directory.

## Related packages

`@textmode/vite-config` works with the following textmode-tooling packages:

| Package                                                       | Relationship                                                |
| ------------------------------------------------------------- | ----------------------------------------------------------- |
| [`@textmode/tsconfig`](../tsconfig/README.md)                 | Library builds compile against the shared TypeScript policy |
| [`@textmode/vite-plugin-glsl`](../vite-plugin-glsl/README.md) | Bundles GLSL shaders inside library builds                  |
| [`@textmode/vitest-config`](../vitest-config/README.md)       | Tests reuse the same Vite plugin wiring                     |

## Package contract

For a package named `textmode.figlet.js`, the consumer must provide:

- `src/index.ts`;
- `main: "./dist/textmode.figlet.umd.js"`;
- `module: "./dist/textmode.figlet.esm.js"`;
- matching root `exports["."].import` and `exports["."].require` entries.

When `textmode.js` is declared as a peer dependency, it is externalized and
mapped to the `textmode` UMD global.

The helper owns the two output formats, filenames, tree-shaking safety,
underscore-prefixed property mangling, minification, package constants,
source alias, clean output directory, and example-server opening behavior.
These policies are intentionally not exposed as consumer overrides.

## Next steps

- **[Read the tooling overview](../../README.md)** for the workspace conventions.
- **[Browse all packages](../README.md)** to find related tooling.
- **[Visit code.textmode.art](https://code.textmode.art/)** for the ecosystem documentation.

## License

The `@textmode/vite-config` package is licensed under the [CC0 1.0 Universal](./LICENSE).
