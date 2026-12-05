# Contributing to textmode-tooling

Thank you for your interest in contributing to `textmode-tooling`.

## Prerequisites

- [Node.js](https://nodejs.org/) 24.15.0 or newer on the Node 24 line, or Node 26 or newer (`.nvmrc` selects Node 24)
- [pnpm](https://pnpm.io/) 10 (`corepack enable`)

## Setup

```bash
pnpm install
pnpm run build
```

## Development workflow

1. Create a feature branch from `dev`.
2. Make your changes in TypeScript under `packages/<name>/src/`.
3. Add or update JSDoc/TSDoc docstrings for any public export.
4. Add or update unit and integration tests under `packages/<name>/test/`.
5. If your change affects a published package, add a changeset:

   ```bash
   pnpm run changeset
   ```

6. Run the full verification suite before opening a pull request:

   ```bash
   pnpm run check
   ```

## Common commands

| Command | Description |
| :--- | :--- |
| `pnpm run build` | Compile all TypeScript packages (`tsc -b`) and mark CLI binaries executable |
| `pnpm run check` | Run build, format check, ESLint, markdownlint, typecheck, TypeDoc check, tests, and package contract checks (`publint` + `attw`) |
| `pnpm run test` | Run Vitest across all workspace packages |
| `pnpm run docs:build` | Generate Markdown TypeDoc API documentation in `docs/api/` |
| `pnpm run check:pack` | Run clean tarball install smoke tests for all five packages |
| `pnpm run format` | Format workspace files with Prettier |

## Releases

This monorepo uses [Changesets](https://github.com/changesets/changesets) for independent package versioning and npm publishing with provenance:

- Pull requests target `dev` and include a changeset file under `.changeset/` when changing published packages.
- When `dev` is promoted to `main`, the Release workflow opens or updates a "Version Packages" pull request.
- Merging the "Version Packages" pull request on `main` publishes updated packages to npm with OIDC provenance.

## Code of Conduct

Participation in this project is governed by the [Code of Conduct](./CODE_OF_CONDUCT.md).

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](./LICENSE).
