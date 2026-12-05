[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/tsconfig](../README.md) / ProjectDescription

# Interface: ProjectDescription

Structured project summary returned by [describeProject](../functions/describeProject.md).

## Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-compileroptions"></a> `compilerOptions` | `Record`\<`string`, `unknown`\> \| `undefined` | Effective compiler options reported by `tsc --showConfig`. |
| <a id="property-config"></a> `config` | `string` | Path to the TypeScript config relative to `projectRoot`. |
| <a id="property-declarations"></a> `declarations` | `object` | Declaration emission settings owned by `textmode-types build`. |
| `declarations.declarationDir` | `string` | - |
| `declarations.declarationMap` | `boolean` | - |
| `declarations.excludedTests` | `boolean` | - |
| `declarations.sourceDir` | `string` | - |
| `declarations.stripInternal` | `boolean` | - |
| `declarations.strippedDocTags` | readonly `string`[] | - |
| `declarations.types` | `string`[] | - |
| <a id="property-files"></a> `files` | `string`[] | Files claimed by the TypeScript project, relative to `projectRoot`. |
| <a id="property-packagename"></a> `packageName` | `string` | Package name from `package.json`. |
| <a id="property-projectroot"></a> `projectRoot` | `string` | Absolute path to the project root. |
| <a id="property-unclaimedfiles"></a> `unclaimedFiles` | `string`[] | Authored TypeScript files not claimed by the project config. |
