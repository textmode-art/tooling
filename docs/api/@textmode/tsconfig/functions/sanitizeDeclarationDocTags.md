[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/tsconfig](../README.md) / sanitizeDeclarationDocTags

# Function: sanitizeDeclarationDocTags()

```ts
function sanitizeDeclarationDocTags(directory): SanitizeDeclarationDocTagsResult;
```

Recursively sanitize emitted `.d.ts`, `.d.mts`, and `.d.cts` files under a directory.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `directory` | `string` | Directory containing emitted declaration files. |

## Returns

[`SanitizeDeclarationDocTagsResult`](../interfaces/SanitizeDeclarationDocTagsResult.md)

The modified file paths and total count of removed tags.

## Throws

When prohibited tags remain after sanitization.
