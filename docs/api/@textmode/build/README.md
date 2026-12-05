[**textmode-tooling v0.0.0**](../../README.md)

***

[textmode-tooling](../../README.md) / @textmode/build

# @textmode/build

Shared build, development server, testing, and GLSL shader pipeline tooling for the `textmode.js` ecosystem.

## Interfaces

| Interface | Description |
| ------ | ------ |
| [TextmodeGlslHostIdentifiersOptions](interfaces/TextmodeGlslHostIdentifiersOptions.md) | Host source rewriting options for [TextmodeGlslOptions](interfaces/TextmodeGlslOptions.md). |
| [TextmodeGlslOptions](interfaces/TextmodeGlslOptions.md) | Configuration options accepted by [textmodeGlsl](functions/textmodeGlsl.md). |
| [TextmodeLibraryOptions](interfaces/TextmodeLibraryOptions.md) | Configuration options accepted by [defineTextmodeLibrary](functions/defineTextmodeLibrary.md). |
| [TextmodeProjectOptions](interfaces/TextmodeProjectOptions.md) | Configuration options accepted by [defineTextmodeProject](functions/defineTextmodeProject.md). |
| [TextmodeWorkspaceProject](interfaces/TextmodeWorkspaceProject.md) | Vitest workspace project entry accepted by [defineTextmodeProject](functions/defineTextmodeProject.md). |

## Functions

| Function | Description |
| ------ | ------ |
| [defineTextmodeLibrary](functions/defineTextmodeLibrary.md) | Create the standard ESM and UMD Vite build configuration for a `textmode.js` library. |
| [defineTextmodeProject](functions/defineTextmodeProject.md) | Create the shared Vitest configuration for a `textmode.js` project. |
| [textmodeGlsl](functions/textmodeGlsl.md) | Create the shared Vite plugin for loading, composing, minifying, and coordinating GLSL shaders. |
