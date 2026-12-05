[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/tsconfig](../README.md) / findUnclaimedFiles

# Function: findUnclaimedFiles()

```ts
function findUnclaimedFiles(project, effectiveConfig?): string[];
```

Find authored TypeScript files that are not included in the effective `tsconfig.json`.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `project` | [`ResolvedTypeScriptProject`](../interfaces/ResolvedTypeScriptProject.md) | Resolved project metadata. |
| `effectiveConfig?` | [`EffectiveTypeScriptConfig`](../interfaces/EffectiveTypeScriptConfig.md) | Optional pre-computed effective TypeScript config. |

## Returns

`string`[]

Sorted list of absolute paths for unclaimed files.
