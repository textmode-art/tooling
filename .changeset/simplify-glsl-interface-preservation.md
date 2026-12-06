---
'@textmode/build': minor
---

Replace `@mapwhit/glsl-minify` and custom uniform/host identifier obfuscation in `textmodeGlsl` with `spglsl` (Google ANGLE):

- Compile, optimize, obfuscate, and post-validate shaders via Google ANGLE while preserving all uniforms and shader I/O declarations (`in`, `out`, `attribute`, `varying`, and `layout(...)` bindings) automatically.
- Remove `publicSymbols`, `hostIdentifiers`, `TextmodeGlslHostIdentifiersOptions`, and host `.ts`/`.js` identifier rewriting.
- Default `textmodeGlsl()` `shaderRoots` to `['src']` and add `glsl?: boolean | TextmodeGlslOptions` shorthand to `defineTextmodeLibrary`.
