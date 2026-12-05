[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/tsconfig](../README.md) / PackageManifest

# Interface: PackageManifest

Package manifest fields read by `@textmode/tsconfig`.

## Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-exports"></a> `exports?` | `Record`\<`string`, `unknown`\> | Package exports map used for declaration consumer verification. |
| <a id="property-name"></a> `name` | `string` | Package name from `package.json`. |
| <a id="property-textmodetypes"></a> `textmodeTypes?` | `object` | Optional `@textmode/tsconfig` declaration emission settings. |
| `textmodeTypes.stripInternal?` | `boolean` | Strip `@internal`-annotated symbols from emitted declarations. |
