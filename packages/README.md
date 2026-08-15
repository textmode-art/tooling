# textmode-tooling packages

The [pnpm](https://pnpm.io/) workspace packages for the [`textmode.js`](https://github.com/humanbydefinition/textmode.js) ecosystem. Each package is
small and focused so individual projects can adopt the pieces they need
without copying setup between repositories.

## Packages

| Package                                      | Purpose                                          |
| -------------------------------------------- | ------------------------------------------------ |
| [`@textmode/build`](./build/README.md)       | Shared Vite, Vitest, and GLSL build tooling      |
| [`@textmode/docs`](./docs/README.md)         | TypeDoc generation and documentation validation |
| [`@textmode/lint`](./lint/README.md)         | Shared ESLint, Prettier, and markdownlint CLI    |
| [`@textmode/release`](./release/README.md)   | Shared release and Git-hook tooling              |
| [`@textmode/tsconfig`](./tsconfig/README.md) | Shared TypeScript presets                        |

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
