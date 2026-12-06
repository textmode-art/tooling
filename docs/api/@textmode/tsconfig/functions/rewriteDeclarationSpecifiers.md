[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/tsconfig](../README.md) / rewriteDeclarationSpecifiers

# Function: rewriteDeclarationSpecifiers()

```ts
function rewriteDeclarationSpecifiers(source, filePath): RewriteDeclarationSpecifiersResult;
```

Rewrite relative module specifiers in declaration source text to explicit ESM extensions for NodeNext compatibility.

Resolves extensionless file imports, directory barrel imports, and TypeScript source extensions against emitted
declaration files on disk while leaving comments, string literal types, and non-relative specifiers untouched.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `source` | `string` | Declaration file source text. |
| `filePath` | `string` | Path to the declaration file on disk, used to resolve relative targets. |

## Returns

[`RewriteDeclarationSpecifiersResult`](../interfaces/RewriteDeclarationSpecifiersResult.md)

The transformed source text and the count of rewritten specifiers.
