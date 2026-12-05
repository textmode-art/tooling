[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/docs](../README.md) / validateExamplesManifest

# Function: validateExamplesManifest()

```ts
function validateExamplesManifest(manifest, options): string[];
```

Validate an examples manifest object against repository files, sketch headers, and TypeDoc `@includeCode` targets.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `manifest` | `unknown` | Parsed JSON contents of `examples/manifest.json`. |
| `options` | [`ValidateExamplesManifestOptions`](../interfaces/ValidateExamplesManifestOptions.md) | Project paths used to resolve sketches and TypeScript source files. |

## Returns

`string`[]

List of human-readable validation error messages (empty when valid).
