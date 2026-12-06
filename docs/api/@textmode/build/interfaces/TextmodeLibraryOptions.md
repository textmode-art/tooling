[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/build](../README.md) / TextmodeLibraryOptions

# Interface: TextmodeLibraryOptions

Configuration options accepted by [defineTextmodeLibrary](../functions/defineTextmodeLibrary.md).

## Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-external"></a> `external?` | `string`[] | Additional external module specifiers beyond `textmode.js`. |
| <a id="property-globalname"></a> `globalName` | `string` | Global variable name exposed by the UMD bundle. |
| <a id="property-globals"></a> `globals?` | `Record`\<`string`, `string`\> | Additional UMD global mappings merged with the default `textmode.js` mapping. |
| <a id="property-glsl"></a> `glsl?` | `boolean` \| [`TextmodeGlslOptions`](TextmodeGlslOptions.md) | Enable the shared GLSL shader plugin (`true` uses default `['src']` roots, or pass [TextmodeGlslOptions](TextmodeGlslOptions.md)). |
| <a id="property-mangleprivateproperties"></a> `manglePrivateProperties?` | `boolean` | Whether Terser mangles unquoted underscore-prefixed properties. Defaults to `true`. |
| <a id="property-open"></a> `open?` | `string` \| `boolean` | Dev server path opened on startup, or `false` to disable. Defaults to `'/examples/index.html'`. |
| <a id="property-plugins"></a> `plugins?` | `PluginOption`[] | Additional Vite plugins to compose into the build. |
| <a id="property-root"></a> `root?` | `string` | Package root directory containing `package.json`. Defaults to `process.cwd()`. |
