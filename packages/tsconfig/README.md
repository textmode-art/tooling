# @textmode/tsconfig

Shared TypeScript configuration presets for textmode.js libraries.

This package provides strict, browser-oriented TypeScript defaults for packages
that build into the textmode.js ecosystem.

## Installation

```bash
npm install -D @textmode/tsconfig typescript
```

## Presets

| Preset                              | Use                                              |
| ----------------------------------- | ------------------------------------------------ |
| `@textmode/tsconfig/base.json`      | Strict browser and Node-compatible base settings |
| `@textmode/tsconfig/typecheck.json` | No-emit type checking                            |
| `@textmode/tsconfig/build.json`     | Declaration-only package builds                  |
| `@textmode/tsconfig/dist.json`      | Type checking generated declaration output       |

## Usage

For day-to-day type checking:

```json
{
	"extends": "@textmode/tsconfig/typecheck.json",
	"include": ["src", "tests"]
}
```

For declaration output:

```json
{
	"extends": "@textmode/tsconfig/build.json",
	"compilerOptions": {
		"rootDir": "./src",
		"outDir": "./dist/types"
	},
	"include": ["src"]
}
```

For checking generated declaration files:

```json
{
	"extends": "@textmode/tsconfig/dist.json"
}
```

## What It Includes

- Targets `ES2022`.
- Uses `ESNext` modules.
- Includes `ES2022`, `DOM`, and `DOM.Iterable` libraries.
- Uses `moduleResolution: "bundler"`.
- Enables strict type checking.
- Enables unused local and parameter checks.
- Enables `resolveJsonModule`, `isolatedModules`, and forced module detection.
- Enables side-effect import checking.

## Notes

Keep package-specific settings such as `rootDir`, `outDir`, `baseUrl`, `paths`,
`types`, and `include` in the consuming repository. The shared presets provide
the baseline; packages still own their source layout.
