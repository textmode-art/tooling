# textmode-tooling packages

The [pnpm](https://pnpm.io/) workspace packages for the [`textmode.js`](https://github.com/humanbydefinition/textmode.js) ecosystem. Each package is
small and focused so individual projects can adopt the pieces they need
without copying setup between repositories.

## Packages

| Package                                                            | Purpose                                         |
| ------------------------------------------------------------------ | ----------------------------------------------- |
| [`@textmode/commitlint-config`](./commitlint-config/README.md)     | Shared Conventional Commit rules                |
| [`@textmode/docs`](./docs/README.md)                               | TypeDoc generation and documentation validation |
| [`@textmode/eslint-config`](./eslint-config/README.md)             | Shared ESLint flat config                       |
| [`@textmode/markdownlint-config`](./markdownlint-config/README.md) | Shared Markdown lint rules                      |
| [`@textmode/prettier-config`](./prettier-config/README.md)         | Shared Prettier formatting                      |
| [`@textmode/release-config`](./release-config/README.md)           | Shared semantic-release flow                    |
| [`@textmode/tooling-scripts`](./tooling-scripts/README.md)         | Repository hooks and maintenance scripts        |
| [`@textmode/tsconfig`](./tsconfig/README.md)                       | Shared TypeScript presets                       |
| [`@textmode/vite-plugin-glsl`](./vite-plugin-glsl/README.md)       | Shared GLSL build plugin                        |
| [`@textmode/vite-config`](./vite-config/README.md)                 | Shared Vite library builds                      |
| [`@textmode/vitest-config`](./vitest-config/README.md)             | Shared Vitest workspace helper                  |

## Development

Install dependencies from the workspace root:

```bash
pnpm install
```

Run the workspace checks:

```bash
pnpm run check
```

## License

The `textmode-tooling` packages are licensed under the [CC0 1.0 Universal](../LICENSE).
