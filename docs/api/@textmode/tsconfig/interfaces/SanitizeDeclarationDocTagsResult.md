[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/tsconfig](../README.md) / SanitizeDeclarationDocTagsResult

# Interface: SanitizeDeclarationDocTagsResult

Result returned after sanitizing all declaration files in a directory.

## Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-changedfiles"></a> `changedFiles` | `string`[] | Absolute paths of files that were modified on disk. |
| <a id="property-removedtags"></a> `removedTags` | `number` | Total number of prohibited tags removed across all files. |
