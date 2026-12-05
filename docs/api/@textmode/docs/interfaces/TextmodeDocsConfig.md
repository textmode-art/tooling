[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/docs](../README.md) / TextmodeDocsConfig

# Interface: TextmodeDocsConfig

Project-level documentation configuration accepted by `defineDocs`.

## Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-apibaseurl"></a> `apiBaseUrl?` | `string` | Base URL for hosted API documentation links. |
| <a id="property-checks"></a> `checks?` | [`DocsChecks`](DocsChecks.md) | API documentation coverage rules. |
| <a id="property-editlink"></a> `editLink?` | `boolean` | Whether VitePress `editLink` is enabled in generated frontmatter. Defaults to `false`. |
| <a id="property-entrypoints"></a> `entryPoints?` | `string`[] | TypeDoc entry points relative to the project root. Defaults to `['src/index.ts']`. |
| <a id="property-examples"></a> `examples?` | `false` \| [`ExamplesPolicy`](ExamplesPolicy.md) | Example sketch validation policy, or `false` to disable example checks. |
| <a id="property-linkentrypoints"></a> `linkEntryPoints?` | [`LinkEntryPoint`](LinkEntryPoint.md)[] | Entry points scanned for JSDoc API-link checks and insertions. |
| <a id="property-memberpagekinds"></a> `memberPageKinds?` | [`MemberPageKind`](../type-aliases/MemberPageKind.md)[] | Member kinds rendered on dedicated pages. Defaults to `['method', 'property', 'accessor']`. |
| <a id="property-outputdir"></a> `outputDir?` | `string` | Output directory for generated API Markdown. Defaults to `api/<package-name>`. |
| <a id="property-sourceroots"></a> `sourceRoots?` | `string`[] | Source root directories eligible for `links add` edits. |
| <a id="property-stripapiselflinks"></a> `stripApiSelfLinks?` | `"minimal"` \| `"full"` | Mode for stripping self-referential hosted API links (`'minimal'` or `'full'`). Defaults to `'full'`. |
| <a id="property-tsconfig"></a> `tsconfig?` | `string` | TypeScript config path relative to the project root. Defaults to `'tsconfig.json'`. |
| <a id="property-typedoc"></a> `typedoc?` | `Record`\<`string`, `unknown`\> | Additional TypeDoc options not owned by `@textmode/docs`. |
