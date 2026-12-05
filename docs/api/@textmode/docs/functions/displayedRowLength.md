[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/docs](../README.md) / displayedRowLength

# Function: displayedRowLength()

```ts
function displayedRowLength(value, markup?): number;
```

Count Unicode code points in a displayed label row after stripping supported formatting tags.

## Parameters

| Parameter | Type | Default value | Description |
| ------ | ------ | ------ | ------ |
| `value` | `string` | `undefined` | Row text to measure. |
| `markup?` | `boolean` | `true` | When `true` (default), strips recognized `[fg=...]`, `[bg=...]`, `[inv]`, `[rot]`, `[fx]`, and `[fy]` markup tags. |

## Returns

`number`

Displayed character count.
