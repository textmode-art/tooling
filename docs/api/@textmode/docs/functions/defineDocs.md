[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/docs](../README.md) / defineDocs

# Function: defineDocs()

```ts
function defineDocs<T>(config): T;
```

Define project-specific documentation policy for `textmode.docs.config.mjs`.

Accepts frozen objects and returns a marked shallow copy. The docs CLI validates
policy values when it loads the project configuration.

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

## Throws

If the supplied config is null, an array, or a primitive.

## Example

```ts
import { defineDocs } from '@textmode/docs';

export default defineDocs({
	entryPoints: ['src/index.ts'],
	examples: false,
});
```
