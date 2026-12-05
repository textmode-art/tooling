[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/tsconfig](../README.md) / findDeclarationDocTags

# Function: findDeclarationDocTags()

```ts
function findDeclarationDocTags(source): string[];
```

Find prohibited TypeDoc category tags remaining in declaration JSDoc comments.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `source` | `string` | Declaration file source text. |

## Returns

`string`[]

List of discovered tag names (such as `@category`).
