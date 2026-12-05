[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/docs](../README.md) / reconcileDates

# Function: reconcileDates()

```ts
function reconcileDates(options): Promise<number>;
```

Reconcile YAML `lastModified` frontmatter dates between baseline and newly generated Markdown pages.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `options` | [`ReconcileDatesOptions`](../interfaces/ReconcileDatesOptions.md) | Baseline directory, target directory, and optional `YYYY-MM-DD` date string. |

## Returns

`Promise`\<`number`\>

Total number of target Markdown pages updated.
