[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/build](../README.md) / textmodeGlsl

# Function: textmodeGlsl()

```ts
function textmodeGlsl(options): Plugin;
```

Create the shared Vite plugin for loading, composing, minifying, and coordinating GLSL shaders.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `options` | [`TextmodeGlslOptions`](../interfaces/TextmodeGlslOptions.md) | Shader roots, include roots, preserved symbols, and optional host rewriting settings. |

## Returns

`Plugin`

Configured Vite plugin instance.

## Throws

If a root list or symbol option has an invalid shape.

## Example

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
