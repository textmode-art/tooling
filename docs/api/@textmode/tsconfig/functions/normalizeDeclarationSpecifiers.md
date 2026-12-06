[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/tsconfig](../README.md) / normalizeDeclarationSpecifiers

# Function: normalizeDeclarationSpecifiers()

```ts
function normalizeDeclarationSpecifiers(directory): NormalizeDeclarationSpecifiersResult;
```

Recursively normalize relative module specifiers across emitted `.d.ts`, `.d.mts`, and `.d.cts` files in a directory.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `directory` | `string` | Directory containing emitted declaration files. |

## Returns

[`NormalizeDeclarationSpecifiersResult`](../interfaces/NormalizeDeclarationSpecifiersResult.md)

The modified file paths and total count of rewritten specifiers.
