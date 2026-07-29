# `@textmode/vite-plugin-glsl`

Shared GLSL loading, composition, minification, and host-identifier
coordination for textmode.js libraries.

## Install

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
