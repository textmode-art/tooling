[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/build](../README.md) / defineTextmodeProject

# Function: defineTextmodeProject()

```ts
function defineTextmodeProject(options?): ViteUserConfigExport;
```

Create the shared Vitest configuration for a `textmode.js` project.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `options?` | [`TextmodeProjectOptions`](../interfaces/TextmodeProjectOptions.md) | Optional alias, coverage, plugin, workspace project, and setup file overrides. |

## Returns

`ViteUserConfigExport`

Vitest configuration object.

## Example

```ts
import { defineTextmodeProject } from '@textmode/build';

export default defineTextmodeProject({
	projects: [{ test: { name: 'unit', include: ['tests/unit/**/*.test.ts'] } }],
});
```
