# @textmode/build

## 0.3.0

### Minor Changes

- [#91](https://github.com/textmode-art/tooling/pull/91) [`ae82c87`](https://github.com/textmode-art/tooling/commit/ae82c87ba66686d377d99caf2db84e529c7069ea) Thanks [@humanbydefinition](https://github.com/humanbydefinition)! - Replace `@mapwhit/glsl-minify` and custom uniform/host identifier obfuscation in `textmodeGlsl` with `spglsl` (Google ANGLE):
  
  - Compile, optimize, obfuscate, and post-validate shaders via Google ANGLE while preserving all uniforms and shader I/O declarations (`in`, `out`, `attribute`, `varying`, and `layout(...)` bindings) automatically.
  - Remove `publicSymbols`, `hostIdentifiers`, `TextmodeGlslHostIdentifiersOptions`, and host `.ts`/`.js` identifier rewriting.
  - Default `textmodeGlsl()` `shaderRoots` to `['src']` and add `glsl?: boolean | TextmodeGlslOptions` shorthand to `defineTextmodeLibrary`.

## 0.2.0

### Minor Changes

- [#81](https://github.com/textmode-art/tooling/pull/81) [`fa2dafc`](https://github.com/textmode-art/tooling/commit/fa2dafc40fa6512e83a4a5b82c36e40ba024342b) Thanks [@humanbydefinition](https://github.com/humanbydefinition)! - Migrate all packages to strict TypeScript with generated declarations and TypeDoc documentation, relicense under MIT, set `engines.node` to `^24.15.0 || >=26.0.0`, and harden CLI, config, and packaging contracts:
  
  - `@textmode/build`: fix scoped package output filenames, add configurable library options, fix GLSL directory containment check, and stop packing internal ambient `.d.ts` files.
  - `@textmode/docs`: integrate `dates reconcile` into unified CLI parsing, avoid mutating frozen configs in `defineDocs`, replace internal `source.parseDiagnostics` access with public TypeScript APIs, and properly escape RegExp metacharacters in `strip-api-self-links`.
  - `@textmode/lint`: export `@textmode/lint/node` and `createLintConfig`, add zero-config ESLint fallback, fix CLI flag forwarding, and ignore nested `**/node_modules/**` in `markdownlint-cli2.jsonc`.
  - `@textmode/release`: install portable Git hooks via `textmode-release hook`, remove import-time filesystem reads from `releaseConfig`, make `createReleaseConfig` build and git asset commands configurable, and fix `installGitHooks` exit status handling.
  - `@textmode/tsconfig`: add complete npm metadata and programmatic TypeScript exports, verify declarations under both `bundler` and `NodeNext` resolution, and discover both `test/` and `tests/`.

### Patch Changes

- [#81](https://github.com/textmode-art/tooling/pull/81) [`d4bc861`](https://github.com/textmode-art/tooling/commit/d4bc8613911036446368964272ed5f0540a32bf9) Thanks [@humanbydefinition](https://github.com/humanbydefinition)! - Clarify public API contracts and organize the implementation around package workflows. Give documentation checks, source link edits, compiler execution, and declaration verification dedicated modules.
