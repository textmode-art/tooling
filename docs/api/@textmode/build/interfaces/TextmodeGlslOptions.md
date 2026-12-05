[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/build](../README.md) / TextmodeGlslOptions

# Interface: TextmodeGlslOptions

Configuration options accepted by [textmodeGlsl](../functions/textmodeGlsl.md).

## Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-hostidentifiers"></a> `hostIdentifiers?` | [`TextmodeGlslHostIdentifiersOptions`](TextmodeGlslHostIdentifiersOptions.md) | Optional host identifier rewriting configuration. |
| <a id="property-includeroots"></a> `includeRoots?` | readonly `string`[] | Project-relative directories permitted for `#include` resolution. Defaults to `shaderRoots`. |
| <a id="property-publicsymbols"></a> `publicSymbols?` | readonly `string`[] | Public GLSL symbol names preserved from minification and obfuscation. |
| <a id="property-shaderroots"></a> `shaderRoots` | readonly `string`[] | Project-relative directories containing shader entry files (`.glsl`, `.vert`, `.frag`). |
