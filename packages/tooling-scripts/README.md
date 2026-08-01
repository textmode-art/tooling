# @textmode/tooling-scripts

Shared repository maintenance scripts for the textmode.js ecosystem.

This package owns Git hook installation.

## Installation

```bash
npm install -D @textmode/tooling-scripts
```

## Binaries

| Binary              | Purpose                                                   |
| ------------------- | --------------------------------------------------------- |
| `install-git-hooks` | Installs shared hooks directly into Git's hooks directory |

## Migration from shared Prettier ignores

`@textmode/tooling-scripts/prettierignore` is no longer published. Keep shared
formatting options in `@textmode/prettier-config` and put each repository's
format exclusions in its root `.prettierignore`. Prettier discovers that file
automatically for both CLI and editor use.
