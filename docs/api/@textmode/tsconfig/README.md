[**textmode-tooling v0.0.0**](../../README.md)

***

[textmode-tooling](../../README.md) / @textmode/tsconfig

# @textmode/tsconfig

<div align="center">

<img alt="@textmode/tsconfig — type textmode strictly" src="../../_media/readme-og-4.png" />

| [![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/) [![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/) | [![docs](https://img.shields.io/badge/docs-vitepress-646cff?logo=vitepress&logoColor=white)](https://code.textmode.art/) [![Discord](https://img.shields.io/discord/1357070706181017691?color=5865F2&label=Discord&logo=discord&logoColor=white)](https://discord.gg/sjrw8QXNks) | [![ko-fi](https://shields.io/badge/ko--fi-donate-ff5f5f?logo=ko-fi)](https://ko-fi.com/V7V8JG2FY) [![GitHub-sponsors](https://img.shields.io/badge/sponsor-30363D?logo=GitHub-Sponsors&logoColor=#EA4AAA)](https://github.com/sponsors/humanbydefinition) |
| :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |

</div>

`@textmode/tsconfig` provides shared [TypeScript](https://www.typescriptlang.org/) policy and task orchestration for [`textmode.js`](https://github.com/humanbydefinition/textmode.js) libraries and [Node.js](https://nodejs.org/) tooling. It owns the strictness presets, the declaration-emission policy, and the `textmode-types` command that runs check, build, verify, and show-config programs.

Use it to keep every package on the same TypeScript policy while letting each project own its authoring scope and paths.

## Features

- **Capability presets** - Environment-independent strictness for browsers, published libraries, Node, and Node tooling.
- **Command-owned programs** - `check`, `build`, `verify`, and `show-config` own their TypeScript task scopes.
- **Declaration policy** - Production declarations emit from `src` to `dist/types` with consistent settings and omit TypeDoc-only category metadata.
- **Consumer verification** - `verify` resolves every export and legal dependency back-reference from an isolated consumer with `skipLibCheck: false`.
- **Optional `@internal` stripping** - Opt in per package without another config file.

## Installation

```bash
npm install -D @textmode/tsconfig typescript
```

## Usage

A library owns one authoring config containing its complete editor and test
scope:

```json
{
	"extends": "@textmode/tsconfig/browser-library.json",
	"include": ["src", "tests", "vite.config.ts", "vitest.config.ts"]
}
```

Task-specific programs are owned by the command:

```text
textmode-types check
textmode-types build
textmode-types verify
textmode-types show-config
```

Every command accepts `--cwd <directory>` and `--project <file>` to select the
project root and TypeScript config.

- `check` rejects authored TypeScript files that are not claimed by the local
  config, then runs a no-emit project check.
- `build` emits production declarations from `src` to `dist/types`, excludes
  co-located tests, disables declaration maps and ambient type packages, and
  removes `@category` and `@categoryDescription` blocks from emitted JSDoc.
  Source comments are unchanged, so TypeDoc continues to use that metadata when
  generating API documentation; other declaration documentation is preserved.
- `verify` resolves every package export from an isolated consumer with
  `skipLibCheck: false`, including dependencies that reference the package or
  one of its exported subpaths.
- `show-config` reports the complete authoring and declaration programs.

The command uses the project's installed TypeScript compiler. Paths and aliases
remain local project data; declaration policy and task scopes are shared.

Packages that intentionally annotate implementation exports with `@internal`
can opt into stripping those declarations without another config file:

```json
{
	"textmodeTypes": {
		"stripInternal": true
	}
}
```

Internal declarations are preserved by default, matching TypeScript's default
and avoiding accidental API removal in packages that historically emitted them.

## Related packages

`@textmode/tsconfig` is the foundation of the tooling stack and is consumed by
the following textmode-tooling packages:

| Package | Relationship |
| --- | --- |
| [`@textmode/docs`](https://github.com/textmode-art/tooling/tree/main/packages/docs) | TypeDoc reads the consumer `tsconfig` |
| [`@textmode/build`](https://github.com/textmode-art/tooling/tree/main/packages/build) | Library builds and tests compile against the shared TypeScript policy |

## Presets

| Preset                                    | Use                                       |
| ----------------------------------------- | ----------------------------------------- |
| `@textmode/tsconfig/strict.json`          | Environment-independent strictness        |
| `@textmode/tsconfig/browser.json`         | Browser and bundler projects              |
| `@textmode/tsconfig/browser-library.json` | Published textmode.js browser libraries   |
| `@textmode/tsconfig/node.json`            | TypeScript running under Node             |
| `@textmode/tsconfig/node-tooling.json`    | Checked JavaScript and TypeScript tooling |

`base.json`, `typecheck.json`, `build.json`, and `dist.json` remain available
as aliases and should not be used by new projects.

## License

The `@textmode/tsconfig` package is licensed under the [MIT License](https://github.com/textmode-art/tooling/blob/main/LICENSE).

Shared TypeScript project orchestration and declaration sanitization utilities for the `textmode.js` ecosystem.

## Classes

| Class | Description |
| ------ | ------ |
| [ProjectError](classes/ProjectError.md) | Error thrown for invalid project layout, missing files, or invalid TypeScript configuration. |

## Interfaces

| Interface | Description |
| ------ | ------ |
| [EffectiveTypeScriptConfig](interfaces/EffectiveTypeScriptConfig.md) | Effective TypeScript configuration returned by `tsc --showConfig`. |
| [PackageManifest](interfaces/PackageManifest.md) | Package manifest fields read by `@textmode/tsconfig`. |
| [ProjectDescription](interfaces/ProjectDescription.md) | Structured project summary returned by [describeProject](functions/describeProject.md). |
| [ResolvedTypeScriptProject](interfaces/ResolvedTypeScriptProject.md) | Resolved TypeScript project metadata. |
| [ResolveProjectOptions](interfaces/ResolveProjectOptions.md) | Options accepted by [resolveProject](functions/resolveProject.md). |
| [SanitizeDeclarationDocTagsResult](interfaces/SanitizeDeclarationDocTagsResult.md) | Result returned after sanitizing all declaration files in a directory. |
| [StripDeclarationDocTagsResult](interfaces/StripDeclarationDocTagsResult.md) | Result returned after stripping prohibited TypeDoc tags from a source string. |

## Variables

| Variable | Description |
| ------ | ------ |
| [STRIPPED\_DECLARATION\_DOC\_TAGS](variables/STRIPPED_DECLARATION_DOC_TAGS.md) | TypeDoc JSDoc tags stripped from emitted declaration files. |

## Functions

| Function | Description |
| ------ | ------ |
| [buildDeclarations](functions/buildDeclarations.md) | Emit production `.d.ts` declarations to `dist/types` and strip TypeDoc category tags. |
| [checkProject](functions/checkProject.md) | Verify that all authored TypeScript files are claimed by the config and pass `tsc --noEmit`. |
| [describeProject](functions/describeProject.md) | Build a JSON-serializable summary of the resolved authoring and declaration TypeScript programs. |
| [discoverAuthoredFiles](functions/discoverAuthoredFiles.md) | Discover authored TypeScript source and config files under standard project directories. |
| [findDeclarationDocTags](functions/findDeclarationDocTags.md) | Find prohibited TypeDoc category tags remaining in declaration JSDoc comments. |
| [findUnclaimedFiles](functions/findUnclaimedFiles.md) | Find authored TypeScript files that are not included in the effective `tsconfig.json`. |
| [readEffectiveConfig](functions/readEffectiveConfig.md) | Run `tsc --showConfig` to obtain the effective TypeScript configuration for a project. |
| [resolveProject](functions/resolveProject.md) | Resolve and validate the package manifest, `tsconfig.json`, and source layout for a project. |
| [sanitizeDeclarationDocTags](functions/sanitizeDeclarationDocTags.md) | Recursively sanitize emitted `.d.ts`, `.d.mts`, and `.d.cts` files under a directory. |
| [stripDeclarationDocTags](functions/stripDeclarationDocTags.md) | Strip TypeDoc category tags (`@category` and `@categoryDescription`) from JSDoc blocks in declaration source text. |
| [verifyDeclarations](functions/verifyDeclarations.md) | Verify that every published package export resolves cleanly from an isolated consumer project. |
