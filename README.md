# textmode-tooling

<div align="center">

<img alt="textmode-tooling — ship textmode with confidence" src=".github/assets/readme-og.png" />

| [![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/) [![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/) [![pnpm](https://img.shields.io/badge/pnpm-F69220?logo=pnpm&logoColor=white)](https://pnpm.io/) | [![docs](https://img.shields.io/badge/docs-vitepress-646cff?logo=vitepress&logoColor=white)](https://code.textmode.art/) [![Discord](https://img.shields.io/discord/1357070706181017691?color=5865F2&label=Discord&logo=discord&logoColor=white)](https://discord.gg/sjrw8QXNks) | [![ko-fi](https://shields.io/badge/ko--fi-donate-ff5f5f?logo=ko-fi)](https://ko-fi.com/V7V8JG2FY) [![GitHub-sponsors](https://img.shields.io/badge/sponsor-30363D?logo=GitHub-Sponsors&logoColor=#EA4AAA)](https://github.com/sponsors/humanbydefinition) |
| :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |

</div>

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

## License

The `textmode-tooling` packages are licensed under the [CC0 1.0 Universal](./LICENSE).
