[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/build](../README.md) / defineTextmodeLibrary

# Function: defineTextmodeLibrary()

```ts
function defineTextmodeLibrary(options): UserConfig;
```

Create the standard ESM and UMD Vite build configuration for a `textmode.js` library.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `options` | [`TextmodeLibraryOptions`](../interfaces/TextmodeLibraryOptions.md) | Library build configuration options. |

## Returns

`UserConfig`

Vite configuration object.

## Throws

If the library entry or package manifest cannot be loaded or the manifest does not match the output layout.

## Throws

If the global name or plugin list is invalid.

## Example

```ts
import { defineTextmodeLibrary } from '@textmode/build';

export default defineTextmodeLibrary({
	globalName: 'TextmodeLibrary',
});
```
