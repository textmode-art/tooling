# `@textmode/vite-plugin-glsl`

<div align="center">

<img alt="@textmode/vite-plugin-glsl — compile textmode shaders" src=".github/assets/readme-og.png" />

| [![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript) [![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/) [![WebGL2](https://img.shields.io/badge/WebGL2-990000?logo=webgl&logoColor=white)](https://www.khronos.org/webgl/) | [![docs](https://img.shields.io/badge/docs-vitepress-646cff?logo=vitepress&logoColor=white)](https://code.textmode.art/) [![Discord](https://img.shields.io/discord/1357070706181017691?color=5865F2&label=Discord&logo=discord&logoColor=white)](https://discord.gg/sjrw8QXNks) | [![ko-fi](https://shields.io/badge/ko--fi-donate-ff5f5f?logo=ko-fi)](https://ko-fi.com/V7V8JG2FY) [![GitHub-sponsors](https://img.shields.io/badge/sponsor-30363D?logo=GitHub-Sponsors&logoColor=#EA4AAA)](https://github.com/sponsors/humanbydefinition) |
| :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |

</div>

`@textmode/vite-plugin-glsl` is a shared [Vite](https://vitejs.dev/) plugin for [GLSL](https://registry.khronos.org/OpenGL/specs/es/3.0/GLSL_ES_Specification_3.00.pdf) loading, composition, minification, and host-identifier coordination in [`textmode.js`](https://github.com/humanbydefinition/textmode.js) libraries. It lets shader authors split GLSL into composable files while keeping the built output small and the host [JavaScript](https://developer.mozilla.org/en-US/docs/Web/JavaScript) in sync.

Use it to bundle shaders through Vite with includes, minification, and deterministic private identifier renaming, without maintaining a per-package GLSL pipeline.

## Features

- **Composable shader loading** - Handles bare `.glsl`, `.vert`, and `.frag` imports; `?raw` and `?url` queries stay with Vite.
- **Include support** - Relative shader includes resolve inside an include root.
- **Coordinated minification** - Minifier failures fall back to unminified shader source.
- **Host identifier renaming** - Deterministically renames private `u_*`/`a_*` declarations together with host references.
- **Strict validation** - Invalid include paths, missing includes, and include cycles fail the build.

## Installation

```sh
npm install --save-dev @textmode/vite-plugin-glsl vite
```

The package owns its GLSL minifier dependency. Vite is a peer dependency so
the plugin uses the consumer project's Vite installation.

## Usage

```ts
import { textmodeGlsl } from '@textmode/vite-plugin-glsl';

export default {
	plugins: [
		textmodeGlsl({
			shaderRoots: ['src/shaders'],
			publicSymbols: ['v_uv', 'fragColor', 'u_texture', 'u_resolution'],
			hostIdentifiers: {
				sourceRoots: ['src'],
			},
		}),
	],
};
```

`shaderRoots`, `includeRoots`, and host source roots are directories relative
to Vite's project root. `includeRoots` defaults to `shaderRoots`.

The plugin handles bare `.glsl`, `.vert`, and `.frag` imports. Imports with a
resource query such as `?raw` or `?url` are left to Vite. Includes must use
relative shader paths and remain inside an include root.

The built-in GLSL/WebGL preserve set is package-owned. Consumers supply only
their public shader ABI through `publicSymbols`. When `hostIdentifiers` is
enabled, private `u_*` and `a_*` declarations are deterministically renamed
together with matching `_setUniform(...)`, `getAttribLocation(...)`, and
object-key references in the configured host roots.

Minifier failures fall back to coordinated, unminified shader source. Invalid
include paths, missing includes, and include cycles fail the build.

## Related packages

`@textmode/vite-plugin-glsl` works with the following textmode-tooling packages:

| Package                                             | Relationship                                        |
| --------------------------------------------------- | --------------------------------------------------- |
| [`@textmode/vite-config`](../vite-config/README.md) | Bundles GLSL shaders inside textmode library builds |

## Next steps

- **[Read the tooling overview](../../README.md)** for the workspace conventions.
- **[Browse all packages](../README.md)** to find related tooling.
- **[Visit code.textmode.art](https://code.textmode.art/)** for the ecosystem documentation.

## License

The `@textmode/vite-plugin-glsl` package is licensed under the [CC0 1.0 Universal](./LICENSE).

## Acknowledgements

- **[`glsl-minify`](https://github.com/mapwhit/glsl-minify)** - The GLSL minifier used by this plugin. License: [MIT License](https://github.com/mapwhit/glsl-minify/blob/main/LICENSE).
