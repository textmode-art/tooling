[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/docs](../README.md) / ExampleQualityResult

# Interface: ExampleQualityResult

Static quality checks returned by [analyzeExampleSource](../functions/analyzeExampleSource.md).

## Extended by

- [`ExampleSourceAnalysis`](ExampleSourceAnalysis.md)

## Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-issues"></a> `issues` | `string`[] | Definite policy or syntax violations found statically. |
| <a id="property-linecount"></a> `lineCount` | `number` | Total number of lines in the sketch source. |
| <a id="property-recognizeddefaults"></a> `recognizedDefaults` | `string`[] | Recognized label palette or divider defaults detected in the sketch. |
| <a id="property-review"></a> `review` | `string`[] | Manual visual or runtime review reminders. |
