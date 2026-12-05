[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/release](../README.md) / githubAssetsFromPackageJson

# Function: githubAssetsFromPackageJson()

```ts
function githubAssetsFromPackageJson(packageJson): string[];
```

Extract publishable JavaScript bundle asset paths (`dist/*.js`, `*.mjs`, `*.cjs`) from `package.json#exports`.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `packageJson` | [`PackageExportsSource`](../interfaces/PackageExportsSource.md) | Parsed `package.json` manifest or partial object containing `exports`. |

## Returns

`string`[]

Sorted list of relative bundle paths without a leading `./`.
