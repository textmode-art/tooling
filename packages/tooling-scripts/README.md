# @textmode/tooling-scripts

Shared repository maintenance scripts for the textmode.js ecosystem.

This package owns Git hook installation and shared formatter exclusions.
Documentation generation and validation moved to `@textmode/docs` in the
breaking `0.4.0` release.

## Installation

```bash
npm install -D @textmode/tooling-scripts
```

## Binaries

| Binary              | Purpose                                                   |
| ------------------- | --------------------------------------------------------- |
| `install-git-hooks` | Installs shared hooks directly into Git's hooks directory |

The package also publishes
`@textmode/tooling-scripts/prettierignore` as a supported subpath export.

## Breaking change in 0.4.0

Install `@textmode/docs` and use the `textmode-docs` command instead of these
removed entrypoints:

- `@textmode/tooling-scripts/config`
- `@textmode/tooling-scripts/typedoc.base.json`
- `@textmode/tooling-scripts/typedoc.member-pages.base.json`
- `@textmode/tooling-scripts/scripts/*`
- `@textmode/tooling-scripts/typedoc-plugins/*`
- `textmode-add-api-links`
- `textmode-check-api-docs`
- `textmode-check-examples`
