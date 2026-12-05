[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/tsconfig](../README.md) / ResolvedTypeScriptProject

# Interface: ResolvedTypeScriptProject

Resolved TypeScript project metadata.

## Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-configpath"></a> `configPath` | `string` | Absolute path to the authoring `tsconfig.json`. |
| <a id="property-declarationdir"></a> `declarationDir` | `string` | Absolute path to the emitted declaration directory (`dist/types`). |
| <a id="property-declarationoptions"></a> `declarationOptions` | `object` | Normalized declaration emission options. |
| `declarationOptions.stripInternal` | `boolean` | Whether `@internal` symbols are stripped from declarations. |
| <a id="property-manifest"></a> `manifest` | [`PackageManifest`](PackageManifest.md) | Parsed `package.json` manifest. |
| <a id="property-manifestpath"></a> `manifestPath` | `string` | Absolute path to `package.json`. |
| <a id="property-root"></a> `root` | `string` | Absolute path to the package root directory. |
| <a id="property-sourcedir"></a> `sourceDir` | `string` | Absolute path to the `src/` directory. |
