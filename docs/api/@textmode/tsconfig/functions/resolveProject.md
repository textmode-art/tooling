[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/tsconfig](../README.md) / resolveProject

# Function: resolveProject()

```ts
function resolveProject(options?): ResolvedTypeScriptProject;
```

Resolve and validate the package manifest, `tsconfig.json`, and source layout for a project.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `options?` | [`ResolveProjectOptions`](../interfaces/ResolveProjectOptions.md) | Working directory and config path overrides. |

## Returns

[`ResolvedTypeScriptProject`](../interfaces/ResolvedTypeScriptProject.md)

Validated project descriptors used by check, build, and verify tasks.

## Throws

When required files or manifest fields are invalid.
