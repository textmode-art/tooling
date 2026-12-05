[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/tsconfig](../README.md) / describeProject

# Function: describeProject()

```ts
function describeProject(project): ProjectDescription;
```

Build a JSON-serializable summary of the resolved authoring and declaration TypeScript programs.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `project` | [`ResolvedTypeScriptProject`](../interfaces/ResolvedTypeScriptProject.md) | Resolved project metadata. |

## Returns

[`ProjectDescription`](../interfaces/ProjectDescription.md)

Structured project summary.
