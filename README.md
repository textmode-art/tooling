# textmode-tooling

<div align="center">

<img alt="textmode-tooling — ship textmode with confidence" src=".github/assets/readme-og.png" />

| [![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/) [![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/) [![pnpm](https://img.shields.io/badge/pnpm-F69220?logo=pnpm&logoColor=white)](https://pnpm.io/) | [![docs](https://img.shields.io/badge/docs-vitepress-646cff?logo=vitepress&logoColor=white)](https://code.textmode.art/) [![Discord](https://img.shields.io/discord/1357070706181017691?color=5865F2&label=Discord&logo=discord&logoColor=white)](https://discord.gg/sjrw8QXNks) | [![ko-fi](https://shields.io/badge/ko--fi-donate-ff5f5f?logo=ko-fi)](https://ko-fi.com/V7V8JG2FY) [![GitHub-sponsors](https://img.shields.io/badge/sponsor-30363D?logo=GitHub-Sponsors&logoColor=#EA4AAA)](https://github.com/sponsors/humanbydefinition) |
| :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |

</div>

Shared TypeScript tooling packages for the [`textmode.js`](https://github.com/humanbydefinition/textmode.js) ecosystem.

This workspace contains the configuration presets, release helpers, linting
rules, testing helpers, and documentation scripts used across `textmode.js`
libraries. The packages are small and focused so individual projects can adopt
the pieces they need without copying setup between repositories.

## Packages

| Package | Purpose |
| --- | --- |
| [`@textmode/build`](./packages/build/README.md) | Shared Vite, Vitest, and GLSL build tooling |
| [`@textmode/docs`](./packages/docs/README.md) | TypeDoc generation and documentation validation |
| [`@textmode/lint`](./packages/lint/README.md) | Shared ESLint, Prettier, and markdownlint CLI |
| [`@textmode/release`](./packages/release/README.md) | Shared release and Git-hook tooling |
| [`@textmode/tsconfig`](./packages/tsconfig/README.md) | Shared TypeScript presets and declaration verification |

## API documentation

Generated TypeDoc Markdown reference for all five packages is available in [docs/api/README.md](./docs/api/README.md).

## Development

Install dependencies:

```bash
pnpm install
```

Build all packages:

```bash
pnpm run build
```

Run the full workspace verification suite (build, formatting, ESLint, markdownlint, typecheck, TypeDoc check, tests, `publint`, and `attw`):

```bash
pnpm run check
```

Generate Markdown API documentation with TypeDoc:

```bash
pnpm run docs:build
```

Run tarball install smoke tests:

```bash
pnpm run check:pack
```

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for the branch, testing, and Changesets release workflow.

## License

The `textmode-tooling` packages are licensed under the [MIT License](./LICENSE).
