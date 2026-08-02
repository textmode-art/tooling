# @textmode/tooling-scripts

Shared repository maintenance scripts for the textmode.js ecosystem.

This package owns Git hook installation and shared project workflow orchestration.

## Installation

```bash
npm install -D @textmode/tooling-scripts
```

## Binaries

| Binary              | Purpose                                                           |
| ------------------- | ----------------------------------------------------------------- |
| `install-git-hooks` | Installs shared hooks directly into Git's hooks directory         |
| `textmode-project`  | Runs the standard consumer `check` and `prepack` script workflows |

## Project workflows

Consumer packages expose named leaf scripts and delegate their common workflows here:

```json
{
	"check": "textmode-project check",
	"prepack": "textmode-project prepack"
}
```

`check` first validates the repository's Node 24 runtime contract, then runs
`format:check`, `lint`, `lint:markdown`, `typecheck`, `docs:check`, `test`,
`build`, and `types:verify` in that order. `prepack` runs `build` and
`types:verify`.

## Migration from shared Prettier ignores

`@textmode/tooling-scripts/prettierignore` is no longer published. Keep shared
formatting options in `@textmode/prettier-config` and put each repository's
format exclusions in its root `.prettierignore`. Prettier discovers that file
automatically for both CLI and editor use.
