[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/tsconfig](../README.md) / discoverAuthoredFiles

# Function: discoverAuthoredFiles()

```ts
function discoverAuthoredFiles(project): Set<string>;
```

Discover authored TypeScript source and config files under standard project directories.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `project` | [`ResolvedTypeScriptProject`](../interfaces/ResolvedTypeScriptProject.md) | Resolved project metadata. |

## Returns

`Set`\<`string`\>

Set of absolute file paths.
