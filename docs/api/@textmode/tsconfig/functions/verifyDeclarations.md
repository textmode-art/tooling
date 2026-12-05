[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/tsconfig](../README.md) / verifyDeclarations

# Function: verifyDeclarations()

```ts
function verifyDeclarations(project): boolean;
```

Verify that every published package export resolves cleanly from an isolated consumer project.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `project` | [`ResolvedTypeScriptProject`](../interfaces/ResolvedTypeScriptProject.md) | Resolved project metadata. |

## Returns

`boolean`

`true` when declarations resolve under both bundler and NodeNext resolution modes.
