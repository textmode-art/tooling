[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/release](../README.md) / ReleaseConfig

# Interface: ReleaseConfig

Complete semantic-release configuration object returned by [createReleaseConfig](../functions/createReleaseConfig.md).

## Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-branches"></a> `branches` | (`string` \| [`ReleaseBranch`](ReleaseBranch.md))[] | Configured release branches. |
| <a id="property-ci"></a> `ci` | `boolean` | Whether semantic-release enforces CI environment checks. |
| <a id="property-dryrun"></a> `dryRun` | `boolean` | Whether semantic-release runs in dry-run mode. |
| <a id="property-plugins"></a> `plugins` | `unknown`[] | Ordered list of semantic-release plugins. |
| <a id="property-tagformat"></a> `tagFormat` | `string` | Git tag template. |
