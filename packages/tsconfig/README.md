# @textmode/tsconfig

Shared TypeScript policy and task orchestration for textmode.js libraries and
Node tooling.

## Installation

```bash
npm install -D @textmode/tsconfig typescript
```

## Capability presets

| Preset                                    | Use                                       |
| ----------------------------------------- | ----------------------------------------- |
| `@textmode/tsconfig/strict.json`          | Environment-independent strictness        |
| `@textmode/tsconfig/browser.json`         | Browser and bundler projects              |
| `@textmode/tsconfig/browser-library.json` | Published textmode.js browser libraries   |
| `@textmode/tsconfig/node.json`            | TypeScript running under Node             |
| `@textmode/tsconfig/node-tooling.json`    | Checked JavaScript and TypeScript tooling |

`base.json`, `typecheck.json`, `build.json`, and `dist.json` remain as
compatibility exports for the 0.x migration and should not be used by new
projects.

## Library usage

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

- `check` rejects authored TypeScript files that are not claimed by the local
  config, then runs a no-emit project check.
- `build` emits production declarations from `src` to `dist/types`, excludes
  co-located tests, and disables declaration maps and ambient type packages.
- `verify` resolves every package export from an isolated consumer with
  `skipLibCheck: false`.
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
