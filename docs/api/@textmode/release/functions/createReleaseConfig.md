[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/release](../README.md) / createReleaseConfig

# Function: createReleaseConfig()

```ts
function createReleaseConfig(options?): ReleaseConfig;
```

Create a semantic-release configuration for a `textmode.js` package.

Reads the current package manifest when the GitHub asset list or release mode is omitted.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `options?` | [`ReleaseConfigOptions`](../interfaces/ReleaseConfigOptions.md) | Optional asset, GitHub release mode, build command, and committed asset overrides. |

## Returns

[`ReleaseConfig`](../interfaces/ReleaseConfig.md)

Configured semantic-release options object.

## Example

```ts
import { createReleaseConfig } from '@textmode/release';

export default createReleaseConfig({ githubRelease: 'direct' });
```
