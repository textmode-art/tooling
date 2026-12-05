[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/docs](../README.md) / ValidateExamplesManifestOptions

# Interface: ValidateExamplesManifestOptions

Options accepted by [validateExamplesManifest](../functions/validateExamplesManifest.md).

## Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-examplesdir"></a> `examplesDir?` | `string` | Relative examples directory name. Defaults to `'examples'`. |
| <a id="property-examplesmanifest"></a> `examplesManifest?` | `string` | Relative path to the examples manifest JSON file. Defaults to `'examples/manifest.json'`. |
| <a id="property-projectroot"></a> `projectRoot` | `string` | Absolute path to the package root containing the examples directory. |
| <a id="property-sourcedir"></a> `sourceDir?` | `string` | Source directory scanned for `{@includeCode ...}` references. Defaults to `<projectRoot>/src`. |
