[**textmode-tooling v0.0.0**](../../README.md)

***

[textmode-tooling](../../README.md) / @textmode/tsconfig

# @textmode/tsconfig

Shared TypeScript project orchestration and declaration sanitization utilities for the `textmode.js` ecosystem.

## Classes

| Class | Description |
| ------ | ------ |
| [ProjectError](classes/ProjectError.md) | Error thrown for invalid project layout, missing files, or invalid TypeScript configuration. |

## Interfaces

| Interface | Description |
| ------ | ------ |
| [EffectiveTypeScriptConfig](interfaces/EffectiveTypeScriptConfig.md) | Effective TypeScript configuration returned by `tsc --showConfig`. |
| [NormalizeDeclarationSpecifiersResult](interfaces/NormalizeDeclarationSpecifiersResult.md) | Result returned after normalizing relative module specifiers across all declaration files in a directory. |
| [PackageManifest](interfaces/PackageManifest.md) | Package manifest fields read by `@textmode/tsconfig`. |
| [ProjectDescription](interfaces/ProjectDescription.md) | Structured project summary returned by [describeProject](functions/describeProject.md). |
| [ResolvedTypeScriptProject](interfaces/ResolvedTypeScriptProject.md) | Resolved TypeScript project metadata. |
| [ResolveProjectOptions](interfaces/ResolveProjectOptions.md) | Options accepted by [resolveProject](functions/resolveProject.md). |
| [RewriteDeclarationSpecifiersResult](interfaces/RewriteDeclarationSpecifiersResult.md) | Result returned after normalizing relative module specifiers in declaration source text. |
| [SanitizeDeclarationDocTagsResult](interfaces/SanitizeDeclarationDocTagsResult.md) | Result returned after sanitizing all declaration files in a directory. |
| [StripDeclarationDocTagsResult](interfaces/StripDeclarationDocTagsResult.md) | Result returned after stripping prohibited TypeDoc tags from a source string. |

## Variables

| Variable | Description |
| ------ | ------ |
| [STRIPPED\_DECLARATION\_DOC\_TAGS](variables/STRIPPED_DECLARATION_DOC_TAGS.md) | TypeDoc JSDoc tags stripped from emitted declaration files. |

## Functions

| Function | Description |
| ------ | ------ |
| [buildDeclarations](functions/buildDeclarations.md) | Emit production `.d.ts` declarations to `dist/types`, strip TypeDoc category tags, and normalize relative module specifiers for NodeNext consumers. |
| [checkProject](functions/checkProject.md) | Verify that all authored TypeScript files are claimed by the config and pass `tsc --noEmit`. |
| [describeProject](functions/describeProject.md) | Build a JSON-serializable summary of the resolved authoring and declaration TypeScript programs. |
| [discoverAuthoredFiles](functions/discoverAuthoredFiles.md) | Discover authored TypeScript source and config files under standard project directories. |
| [findDeclarationDocTags](functions/findDeclarationDocTags.md) | Find prohibited TypeDoc category tags remaining in declaration JSDoc comments. |
| [findUnclaimedFiles](functions/findUnclaimedFiles.md) | Find authored TypeScript files that are not included in the effective `tsconfig.json`. |
| [normalizeDeclarationSpecifiers](functions/normalizeDeclarationSpecifiers.md) | Recursively normalize relative module specifiers across emitted `.d.ts`, `.d.mts`, and `.d.cts` files in a directory. |
| [readEffectiveConfig](functions/readEffectiveConfig.md) | Run `tsc --showConfig` to obtain the effective TypeScript configuration for a project. |
| [resolveProject](functions/resolveProject.md) | Resolve and validate the package manifest, `tsconfig.json`, and source layout for a project. |
| [rewriteDeclarationSpecifiers](functions/rewriteDeclarationSpecifiers.md) | Rewrite relative module specifiers in declaration source text to explicit ESM extensions for NodeNext compatibility. |
| [sanitizeDeclarationDocTags](functions/sanitizeDeclarationDocTags.md) | Recursively sanitize emitted `.d.ts`, `.d.mts`, and `.d.cts` files under a directory. |
| [stripDeclarationDocTags](functions/stripDeclarationDocTags.md) | Strip TypeDoc category tags (`@category` and `@categoryDescription`) from JSDoc blocks in declaration source text. |
| [verifyDeclarations](functions/verifyDeclarations.md) | Check package declarations from a temporary consumer using bundler and NodeNext resolution. |
