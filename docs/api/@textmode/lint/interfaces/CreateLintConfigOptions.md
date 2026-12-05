[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/lint](../README.md) / CreateLintConfigOptions

# Interface: CreateLintConfigOptions

Configuration options for [createLintConfig](../functions/createLintConfig.md).

## Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-environment"></a> `environment?` | [`LintEnvironment`](../type-aliases/LintEnvironment.md) | Runtime globals preset to apply. Defaults to `'browser'`. |
| <a id="property-files"></a> `files?` | `string`[] | File glob patterns checked by the preset. |
| <a id="property-ignores"></a> `ignores?` | `string`[] | Additional directory or file ignore patterns. |
| <a id="property-rules"></a> `rules?` | `RulesConfig` | Optional ESLint rule overrides merged into the base config. |
