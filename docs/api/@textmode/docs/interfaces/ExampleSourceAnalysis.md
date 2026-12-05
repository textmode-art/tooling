[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/docs](../README.md) / ExampleSourceAnalysis

# Interface: ExampleSourceAnalysis

Complete static analysis output returned by [analyzeExampleSource](../functions/analyzeExampleSource.md).

## Extends

- [`ExampleQualityResult`](ExampleQualityResult.md)

## Properties

| Property | Type | Description | Inherited from |
| ------ | ------ | ------ | ------ |
| <a id="property-issues"></a> `issues` | `string`[] | Definite policy or syntax violations found statically. | [`ExampleQualityResult`](ExampleQualityResult.md).[`issues`](ExampleQualityResult.md#property-issues) |
| <a id="property-labeldeclaration"></a> `labelDeclaration` | [`LabelDeclarationInfo`](LabelDeclarationInfo.md) \| `null` | Conventional top-level label layer declaration, or `null` if none was found. | - |
| <a id="property-linecount"></a> `lineCount` | `number` | Total number of lines in the sketch source. | [`ExampleQualityResult`](ExampleQualityResult.md).[`lineCount`](ExampleQualityResult.md#property-linecount) |
| <a id="property-recognizeddefaults"></a> `recognizedDefaults` | `string`[] | Recognized label palette or divider defaults detected in the sketch. | [`ExampleQualityResult`](ExampleQualityResult.md).[`recognizedDefaults`](ExampleQualityResult.md#property-recognizeddefaults) |
| <a id="property-review"></a> `review` | `string`[] | Manual visual or runtime review reminders. | [`ExampleQualityResult`](ExampleQualityResult.md).[`review`](ExampleQualityResult.md#property-review) |
