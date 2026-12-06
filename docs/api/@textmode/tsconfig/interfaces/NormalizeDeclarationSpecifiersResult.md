[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/tsconfig](../README.md) / NormalizeDeclarationSpecifiersResult

# Interface: NormalizeDeclarationSpecifiersResult

Result returned after normalizing relative module specifiers across all declaration files in a directory.

## Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-changedfiles"></a> `changedFiles` | `string`[] | Absolute paths of files that were modified on disk. |
| <a id="property-rewrittenspecifiers"></a> `rewrittenSpecifiers` | `number` | Total number of relative module specifiers rewritten across all files. |
