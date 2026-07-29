# `@textmode/vite-config`

Shared Vite 8 library configuration for textmode.js packages.

The package derives the library entry, package alias, ESM and UMD filenames,
version constant, and `textmode.js` externalization from the consumer's
`package.json`. It validates those conventions before Vite starts building.

## Install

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
