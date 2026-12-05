[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/tsconfig](../README.md) / checkProject

# Function: checkProject()

```ts
function checkProject(project): boolean;
```

Verify that all authored TypeScript files are claimed by the config and pass `tsc --noEmit`.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `project` | [`ResolvedTypeScriptProject`](../interfaces/ResolvedTypeScriptProject.md) | Resolved project metadata. |

## Returns

`boolean`

`true` when every file is claimed and type checking succeeds.
