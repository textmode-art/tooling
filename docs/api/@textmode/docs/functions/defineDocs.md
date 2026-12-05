[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/docs](../README.md) / defineDocs

# Function: defineDocs()

```ts
function defineDocs<T>(config): T;
```

Define project-specific documentation policy for `textmode.docs.config.mjs`.

Returns a non-mutated shallow copy tagged with the internal configuration marker,
so frozen input objects are accepted safely.

## Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-t"></a> `T` *extends* [`TextmodeDocsConfig`](../interfaces/TextmodeDocsConfig.md) |

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `config` | `T` | Documentation configuration object. |

## Returns

`T`

Marked configuration copy.

## Example

```ts
import { defineDocs } from '@textmode/docs';

export default defineDocs({
	entryPoints: ['src/index.ts'],
	examples: false,
});
```
