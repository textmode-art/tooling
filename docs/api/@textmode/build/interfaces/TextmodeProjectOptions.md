[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/build](../README.md) / TextmodeProjectOptions

# Interface: TextmodeProjectOptions

Configuration options accepted by [defineTextmodeProject](../functions/defineTextmodeProject.md).

## Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-alias"></a> `alias?` | `Record`\<`string`, `string`\> | Path aliases merged on top of the default `@ -> src` alias. |
| <a id="property-coverage"></a> `coverage?` | `Record`\<`string`, `unknown`\> | Vitest coverage configuration object. |
| <a id="property-plugins"></a> `plugins?` | `PluginOption`[] | Vite plugins passed to the test runner. |
| <a id="property-projects"></a> `projects?` | [`TextmodeWorkspaceProject`](TextmodeWorkspaceProject.md)[] | Vitest workspace projects. |
| <a id="property-setupfiles"></a> `setupFiles?` | `string`[] | Setup files executed before each test suite. |
