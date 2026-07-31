# textmode-tooling

Shared tooling packages for the textmode.js ecosystem.

This workspace contains the configuration presets, release helpers, linting
rules, testing helpers, and documentation scripts used across textmode.js
libraries. The packages are intentionally small and focused so individual
projects can adopt the pieces they need without copying setup between
repositories.

## Packages

| Package                                                                     | Purpose                                          |
| --------------------------------------------------------------------------- | ------------------------------------------------ |
| [`@textmode/commitlint-config`](./packages/commitlint-config/README.md)     | Shared Conventional Commit rules                 |
| [`@textmode/design-system`](./packages/design-system/README.md)             | React-free visual foundations and CSS primitives |
| [`@textmode/docs`](./packages/docs/README.md)                               | TypeDoc generation and documentation validation  |
| [`@textmode/eslint-config`](./packages/eslint-config/README.md)             | Shared ESLint flat config                        |
| [`@textmode/markdownlint-config`](./packages/markdownlint-config/README.md) | Shared Markdown lint rules                       |
| [`@textmode/prettier-config`](./packages/prettier-config/README.md)         | Shared Prettier formatting                       |
| [`@textmode/release-config`](./packages/release-config/README.md)           | Shared semantic-release flow                     |
| [`@textmode/tooling-scripts`](./packages/tooling-scripts/README.md)         | Repository hooks and maintenance scripts         |
| [`@textmode/tsconfig`](./packages/tsconfig/README.md)                       | Shared TypeScript presets                        |
| [`@textmode/vite-plugin-glsl`](./packages/vite-plugin-glsl/README.md)       | Shared GLSL build plugin                         |
| [`@textmode/vite-config`](./packages/vite-config/README.md)                 | Shared Vite library builds                       |
| [`@textmode/vitest-config`](./packages/vitest-config/README.md)             | Shared Vitest workspace helper                   |

## Development

Install dependencies:

```bash
pnpm install
```

Run the workspace checks:

```bash
pnpm run check
```

Run the tooling script tests:

```bash
pnpm run test
```

Check formatting:

```bash
pnpm run check:format
```

## Publishing

CI runs `scripts/publish-changed-packages.mjs` from `main` after the workspace
checks pass. Package READMEs are included in each published package so npm users
can read setup guidance without opening the monorepo.
