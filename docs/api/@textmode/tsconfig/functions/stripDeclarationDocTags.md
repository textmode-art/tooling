[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/tsconfig](../README.md) / stripDeclarationDocTags

# Function: stripDeclarationDocTags()

```ts
function stripDeclarationDocTags(source): StripDeclarationDocTagsResult;
```

Strip TypeDoc category tags (`@category` and `@categoryDescription`) from JSDoc blocks in declaration source text.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `source` | `string` | Declaration file source text. |

## Returns

[`StripDeclarationDocTagsResult`](../interfaces/StripDeclarationDocTagsResult.md)

The transformed source text and the count of removed tags.
