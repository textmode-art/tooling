[**textmode-tooling v0.0.0**](../../README.md)

***

[textmode-tooling](../../README.md) / @textmode/build

# @textmode/build

<div align="center">

<img alt="@textmode/build — build textmode with vite and vitest" src="../../_media/readme-og.png" />

| [![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/) [![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/) [![Vitest](https://img.shields.io/badge/Vitest-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev/) | [![docs](https://img.shields.io/badge/docs-vitepress-646cff?logo=vitepress&logoColor=white)](https://code.textmode.art/) [![Discord](https://img.shields.io/discord/1357070706181017691?color=5865F2&label=Discord&logo=discord&logoColor=white)](https://discord.gg/sjrw8QXNks) | [![ko-fi](https://shields.io/badge/ko--fi-donate-ff5f5f?logo=ko-fi)](https://ko-fi.com/V7V8JG2FY) [![GitHub-sponsors](https://img.shields.io/badge/sponsor-30363D?logo=GitHub-Sponsors&logoColor=#EA4AAA)](https://github.com/sponsors/humanbydefinition) |
| :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |

</div>

`@textmode/build` owns build, dev, preview, and test tooling for the [`textmode.js`](https://github.com/humanbydefinition/textmode.js) ecosystem. It bundles [Vite](https://vitejs.dev/), [Vitest](https://vitest.dev/), Terser, jsdom, and the shared GLSL plugin behind one `textmode-build` command, so consumers no longer install or configure the engines themselves.

Use it to give every repository the same library build, dev server, preview, and test behavior without repeating engine dependencies or config files.

## Features

- **One package, multiple engines** - Vite, Vitest, Terser, jsdom, `@vitest/coverage-v8`, and `@mapwhit/glsl-minify` are implementation dependencies, not peer dependencies. Consumers install only `@textmode/build`.
- **One command** - `textmode-build build`, `dev`, `preview`, `test`, and `test:watch` cover the whole surface.
- **Zero config** - Conventional library projects need no Vite or Vitest configuration; the shared `defineTextmodeLibrary` and `defineTextmodeProject` helpers ship in the package.
- **Shared GLSL pipeline** - The `textmodeGlsl` plugin (loading, composition, minification, and identifier coordination) is included.

## Installation

```bash
npm install -D @textmode/build
```

No engine dependencies are required.

## Usage

Conventional projects create a `vite.config.ts` that uses the shared library helper:

```ts
import { defineTextmodeLibrary } from '@textmode/build';

export default defineTextmodeLibrary({
	globalName: 'TextmodeLibrary',
});
```

Add-ons with shaders compose the GLSL plugin:

```ts
import { defineTextmodeLibrary, textmodeGlsl } from '@textmode/build';

export default defineTextmodeLibrary({
	globalName: 'TextmodeFilters',
	plugins: [
		textmodeGlsl({
			shaderRoots: ['src/shaders'],
			includeRoots: ['src/shaders'],
		}),
	],
});
```

Projects with a Vitest workspace create a `vitest.config.ts`:

```ts
import { defineTextmodeProject } from '@textmode/build';

export default defineTextmodeProject({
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

Then delegate the standard scripts:

```json
{
	"scripts": {
		"dev": "textmode-build dev --port 5177 --host",
		"build:bundle": "textmode-build build",
		"preview": "textmode-build preview",
		"test": "textmode-build test",
		"test:watch": "textmode-build test:watch",
		"test:unit": "textmode-build test --project unit"
	}
}
```

## Commands

```text
textmode-build build [args...]
textmode-build dev [args...]
textmode-build preview [args...]
textmode-build test [args...]
textmode-build test:watch [args...]
```

- `build` runs a production Vite build.
- `dev` starts the Vite dev server.
- `preview` starts the Vite preview server.
- `test` runs Vitest once.
- `test:watch` runs Vitest in watch mode.

Every argument after the command is forwarded to the underlying engine, so
`textmode-build test --project unit`, `textmode-build test --coverage`, and
`textmode-build dev --port 5177 --host` work without special handling.

Every command accepts `--cwd <directory>`, `--help`, and `--version`. Exit
status `0` means success, `1` means the engine reported a problem, and `2`
means the invocation was invalid.

## Configuration

### Library builds

`defineTextmodeLibrary` derives the output contract from `package.json`:

- `src/index.ts` is the library entry.
- `package.json#main` must point to `./dist/<name>.umd.js`.
- `package.json#module` must point to `./dist/<name>.esm.js`.
- `package.json#exports["."]` must declare matching `import` and `require` outputs.

It emits ESM and UMD bundles with Terser minification, externalizes `textmode.js`
when it is a declared peer dependency, maps the peer to the `textmode` UMD
global, and sets `__TEXTMODE_VERSION__` and `IS_MINIFIED` build constants.

### Tests

`defineTextmodeProject` uses Vitest with a jsdom environment and `globals`,
applies a `@` alias to `src`, and supports `projects`, `coverage`, `plugins`,
`setupFiles`, and custom `alias` entries. If your test files import from
`vitest` directly, keep `vitest` as a devDependency for type resolution.

### GLSL

`textmodeGlsl` requires project-relative `shaderRoots` (and optional
`includeRoots`). It rewrites bare `.glsl`/`.vert`/`.frag` imports into
coordinated modules, resolves `#include` graphs, minifies shaders, and
optionally rewrites private host identifiers when `hostIdentifiers.sourceRoots`
is provided.

## Related packages

`@textmode/build` works with the following textmode-tooling packages:

| Package | Relationship |
| --- | --- |
| [`@textmode/release`](https://github.com/textmode-art/tooling/tree/main/packages/release) | Publishes artifacts produced by this package's `build` script |
| [`@textmode/tsconfig`](https://github.com/textmode-art/tooling/tree/main/packages/tsconfig) | Library builds compile against the shared TypeScript policy |

## License

The `@textmode/build` package is licensed under the [MIT License](https://github.com/textmode-art/tooling/blob/main/LICENSE).

## Acknowledgements

- **[Vite](https://vitejs.dev/)**
  - The bundler and dev server behind `textmode-build build`, `dev`, and `preview`.
  - License: [MIT](https://github.com/vitejs/vite/blob/main/LICENSE).
- **[Vitest](https://vitest.dev/)**
  - The test runner behind `textmode-build test` and `test:watch`.
  - License: [MIT](https://github.com/vitest-dev/vitest/blob/main/LICENSE).
- **[`glsl-minify`](https://github.com/mapwhit/glsl-minify)**
  - The GLSL minifier used by the shared plugin.
  - License: [MIT](https://github.com/mapwhit/glsl-minify/blob/main/LICENSE).

Shared build, development server, testing, and GLSL shader pipeline tooling for the `textmode.js` ecosystem.

## Interfaces

| Interface | Description |
| ------ | ------ |
| [TextmodeGlslHostIdentifiersOptions](interfaces/TextmodeGlslHostIdentifiersOptions.md) | Host source rewriting options for [TextmodeGlslOptions](interfaces/TextmodeGlslOptions.md). |
| [TextmodeGlslOptions](interfaces/TextmodeGlslOptions.md) | Configuration options accepted by [textmodeGlsl](functions/textmodeGlsl.md). |
| [TextmodeLibraryOptions](interfaces/TextmodeLibraryOptions.md) | Configuration options accepted by [defineTextmodeLibrary](functions/defineTextmodeLibrary.md). |
| [TextmodeProjectOptions](interfaces/TextmodeProjectOptions.md) | Configuration options accepted by [defineTextmodeProject](functions/defineTextmodeProject.md). |
| [TextmodeWorkspaceProject](interfaces/TextmodeWorkspaceProject.md) | Vitest workspace project entry accepted by [defineTextmodeProject](functions/defineTextmodeProject.md). |

## Functions

| Function | Description |
| ------ | ------ |
| [defineTextmodeLibrary](functions/defineTextmodeLibrary.md) | Create the standard ESM and UMD Vite build configuration for a `textmode.js` library. |
| [defineTextmodeProject](functions/defineTextmodeProject.md) | Create the shared Vitest configuration for a `textmode.js` project. |
| [textmodeGlsl](functions/textmodeGlsl.md) | Create the shared Vite plugin for loading, composing, minifying, and coordinating GLSL shaders. |
