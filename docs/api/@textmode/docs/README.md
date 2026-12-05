[**textmode-tooling v0.0.0**](../../README.md)

***

[textmode-tooling](../../README.md) / @textmode/docs

# @textmode/docs

Shared TypeDoc documentation generation, API policy checks, date reconciliation, and example validation for `textmode.js`.

## Interfaces

| Interface | Description |
| ------ | ------ |
| [AnalyzeExampleSourceOptions](interfaces/AnalyzeExampleSourceOptions.md) | Options accepted by [analyzeExampleSource](functions/analyzeExampleSource.md). |
| [DocsChecks](interfaces/DocsChecks.md) | Reflection kinds checked for API links, docstrings, and `@example` tags. |
| [ExampleLabelSchema](interfaces/ExampleLabelSchema.md) | Shared example label schema constants used by sketch quality checks. |
| [ExampleQualityResult](interfaces/ExampleQualityResult.md) | Static quality checks returned by [analyzeExampleSource](functions/analyzeExampleSource.md). |
| [ExampleSourceAnalysis](interfaces/ExampleSourceAnalysis.md) | Complete static analysis output returned by [analyzeExampleSource](functions/analyzeExampleSource.md). |
| [ExamplesPolicy](interfaces/ExamplesPolicy.md) | Policy options controlling example gallery validation. |
| [LabelDeclarationInfo](interfaces/LabelDeclarationInfo.md) | Location of a conventional top-level `const label... = <instance>.layers.add(...)` declaration. |
| [LinkEntryPoint](interfaces/LinkEntryPoint.md) | Entry point definition for JSDoc API-link verification and insertion. |
| [ReconcileDatesOptions](interfaces/ReconcileDatesOptions.md) | Options accepted by [reconcileDates](functions/reconcileDates.md). |
| [TextmodeDocsConfig](interfaces/TextmodeDocsConfig.md) | Project-level documentation configuration accepted by `defineDocs`. |
| [ValidateExamplesManifestOptions](interfaces/ValidateExamplesManifestOptions.md) | Options accepted by [validateExamplesManifest](functions/validateExamplesManifest.md). |

## Type Aliases

| Type Alias | Description |
| ------ | ------ |
| [MemberPageKind](type-aliases/MemberPageKind.md) | Member reflection kind names that may be rendered on dedicated API pages. |
| [ReflectionKindName](type-aliases/ReflectionKindName.md) | Supported TypeDoc reflection kind names configurable in `@textmode/docs`. |

## Variables

| Variable | Description |
| ------ | ------ |
| [exampleLabelSchema](variables/exampleLabelSchema.md) | Default label layout and color palette schema for `textmode.js` example sketches. |

## Functions

| Function | Description |
| ------ | ------ |
| [analyzeExampleSource](functions/analyzeExampleSource.md) | Analyze a `textmode.js` example sketch for static syntax, header, viewport, and label policy compliance. |
| [defineDocs](functions/defineDocs.md) | Define project-specific documentation policy for `textmode.docs.config.mjs`. |
| [displayedRowLength](functions/displayedRowLength.md) | Count Unicode code points in a displayed label row after stripping supported formatting tags. |
| [reconcileDates](functions/reconcileDates.md) | Reconcile YAML `lastModified` frontmatter dates between baseline and newly generated Markdown pages. |
| [validateExamplesManifest](functions/validateExamplesManifest.md) | Validate an examples manifest object against repository files, sketch headers, and TypeDoc `@includeCode` targets. |
