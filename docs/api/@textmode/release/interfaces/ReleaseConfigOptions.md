[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/release](../README.md) / ReleaseConfigOptions

# Interface: ReleaseConfigOptions

Options accepted by [createReleaseConfig](../functions/createReleaseConfig.md).

## Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-buildcommand"></a> `buildCommand?` | `string` | Command executed during `@semantic-release/exec` prepare step. Defaults to `'npm run build --if-present'`. |
| <a id="property-gitassets"></a> `gitAssets?` | `string`[] | Files committed back by `@semantic-release/git`. Defaults to `['package.json', 'package-lock.json']`. |
| <a id="property-githubassets"></a> `githubAssets?` | `string`[] | JavaScript bundle asset paths attached to the GitHub release. Defaults to assets derived from `package.json#exports`. |
| <a id="property-githubrelease"></a> `githubRelease?` | `string` | GitHub release visibility mode (`'draft'` or `'direct'`). Defaults to `package.json#textmodeRelease.githubRelease` or `'draft'`. |
