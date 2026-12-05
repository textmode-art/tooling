[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/tsconfig](../README.md) / verifyDeclarations

# Function: verifyDeclarations()

```ts
function verifyDeclarations(project): boolean;
```

Check package declarations from a temporary consumer using bundler and NodeNext resolution.

JSON config exports are outside the declaration check.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `project` | [`ResolvedTypeScriptProject`](../interfaces/ResolvedTypeScriptProject.md) | Resolved project metadata. |

## Returns

`boolean`

`true` when declarations resolve under both bundler and NodeNext resolution modes.
