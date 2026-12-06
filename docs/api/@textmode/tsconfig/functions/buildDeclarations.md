[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/tsconfig](../README.md) / buildDeclarations

# Function: buildDeclarations()

```ts
function buildDeclarations(project): boolean;
```

Emit production `.d.ts` declarations to `dist/types`, strip TypeDoc category tags, and normalize relative module
specifiers for NodeNext consumers.

Replaces the contents of the declaration output directory before running the compiler.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `project` | [`ResolvedTypeScriptProject`](../interfaces/ResolvedTypeScriptProject.md) | Resolved project metadata. |

## Returns

`boolean`

`true` when declarations emit, sanitize, and normalize without error.
