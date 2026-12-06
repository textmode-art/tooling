[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/build](../README.md) / textmodeGlsl

# Function: textmodeGlsl()

```ts
function textmodeGlsl(options?): Plugin;
```

Create the shared Vite plugin for loading, composing, validating, and minifying GLSL shaders via `spglsl` (ANGLE).

Preserves all uniforms and shader I/O declarations (`in`, `out`, `attribute`, `varying`, and `layout(...)`
bindings) while obfuscating internal variables, helper functions, and `#include` chunks.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `options?` | [`TextmodeGlslOptions`](../interfaces/TextmodeGlslOptions.md) | Optional shader and include root directories. |

## Returns

`Plugin`

Configured Vite plugin instance.

## Throws

If the options object or a root list has an invalid shape.

## Example

```ts
import { defineTextmodeLibrary, textmodeGlsl } from '@textmode/build';

export default defineTextmodeLibrary({
	globalName: 'TextmodeFilters',
	plugins: [
		textmodeGlsl({
			shaderRoots: ['src/shaders'],
		}),
	],
});
```
