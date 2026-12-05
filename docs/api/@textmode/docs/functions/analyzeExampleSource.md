[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/docs](../README.md) / analyzeExampleSource

# Function: analyzeExampleSource()

```ts
function analyzeExampleSource(content, options?): ExampleSourceAnalysis;
```

Analyze a `textmode.js` example sketch for static syntax, header, viewport, and label policy compliance.

A definite policy violation appears in `issues`. Checks that require runtime or visual evidence appear in `review`.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `content` | `string` | JavaScript sketch source text. |
| `options?` | [`AnalyzeExampleSourceOptions`](../interfaces/AnalyzeExampleSourceOptions.md) | Optional expected manifest title and filename. |

## Returns

[`ExampleSourceAnalysis`](../interfaces/ExampleSourceAnalysis.md)

Line count, definite issues, review reminders, recognized defaults, and optional label declaration info.
