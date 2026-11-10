# @textmode/docs

<div align="center">

<img alt="@textmode/docs — doc textmode with typedoc" src=".github/assets/readme-og.png" />

| [![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript) [![TypeDoc](https://img.shields.io/badge/TypeDoc-3D9970)](https://typedoc.org/) | [![docs](https://img.shields.io/badge/docs-vitepress-646cff?logo=vitepress&logoColor=white)](https://code.textmode.art/) [![Discord](https://img.shields.io/discord/1357070706181017691?color=5865F2&label=Discord&logo=discord&logoColor=white)](https://discord.gg/sjrw8QXNks) | [![ko-fi](https://shields.io/badge/ko--fi-donate-ff5f5f?logo=ko-fi)](https://ko-fi.com/V7V8JG2FY) [![GitHub-sponsors](https://img.shields.io/badge/sponsor-30363D?logo=GitHub-Sponsors&logoColor=#EA4AAA)](https://github.com/sponsors/humanbydefinition) |
| :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |

</div>

`@textmode/docs` provides shared documentation generation and validation for public [`textmode.js`](https://github.com/humanbydefinition/textmode.js) libraries. The package owns the [TypeDoc](https://typedoc.org/) stack, Markdown plugins, public API checks, example validation, and API-link maintenance behind one command.

Use it to generate, validate, and maintain API documentation for every library without maintaining a per-repository TypeDoc setup.

## Features

- **One-command documentation** - Generate, check, watch, and maintain API links through `textmode-docs`.
- **Shared TypeDoc stack** - TypeDoc plus plugins with registered defaults and project-owned policy via `textmode.docs.config.mjs`.
- **Public API validation** - Requires docstrings and examples on every public API reflection.
- **Example policy checks** - Gallery, manifest, and sketch checks with hardcoded source bases rejected.
- **API-link maintenance** - Idempotent JSDoc link insertion across configured source roots.
- **Strict by default** - Warnings become errors; exit codes distinguish success, validation failure, and invocation failure.

## Installation

```bash
npm install --save-dev @textmode/docs typescript
```

## Usage

Conventional projects need no configuration file. Create
`textmode.docs.config.mjs` at the project root only for policy that differs
from the shared defaults:

```js
import { defineDocs } from '@textmode/docs';

export default defineDocs({
	entryPoints: ['src/index.ts'],
	linkEntryPoints: [
		{
			path: 'src/index.ts',
			tsconfig: 'tsconfig.json',
			namespaceExportsOnly: false,
		},
	],
	sourceRoots: ['src'],
	outputDir: 'api/example-package',
	apiBaseUrl: 'https://code.textmode.art/api/example-package',
	tsconfig: 'tsconfig.json',
	memberPageKinds: ['method', 'property', 'accessor'],
	stripApiSelfLinks: 'full',
	checks: {
		apiLinks: ['class', 'interface', 'typeAlias', 'enum', 'variable', 'function', 'method', 'accessor', 'property'],
		docstrings: [
			'class',
			'interface',
			'typeAlias',
			'enum',
			'variable',
			'function',
			'method',
			'accessor',
			'property',
		],
		examples: ['function', 'method', 'accessor'],
	},
	examples: {
		forbidGallerySourceBase: true,
	},
	typedoc: {},
});
```

Paths resolve relative to the project root containing `package.json`.

Supported reflection names are `class`, `interface`, `typeAlias`, `enum`,
`variable`, `function`, `method`, `accessor`, and `property`. Set
`examples: false` to disable gallery, manifest, and sketch checks for a package
without examples.

The `typedoc` object can override registered TypeDoc options except
`entryPoints`, `out`, `tsconfig`, `plugin`, `router`, `emit`, `watch`,
`treatWarningsAsErrors`, `treatValidationWarningsAsErrors`, and options whose
names begin with `textmode`. TypeDoc options are configured here, not through
`package.json#typedocOptions`.

`editLink: true` enables the "Edit this page on GitHub" link on generated
API pages for the package. The default (`false`) omits the link because API
reference is generated and should not be edited in place via the docs site.

## Related packages

`@textmode/docs` works with the following textmode-tooling packages:

| Package                                       | Relationship                          |
| --------------------------------------------- | ------------------------------------- |
| [`@textmode/tsconfig`](../tsconfig/README.md) | TypeDoc reads the consumer `tsconfig` |

## Configuration

### Defaults

| Setting                        | Default                                               |
| ------------------------------ | ----------------------------------------------------- |
| Package name and description   | `package.json`                                        |
| Entrypoint and link entrypoint | `src/index.ts`                                        |
| Source roots                   | Derived from link entrypoints                         |
| TypeScript config              | `tsconfig.json`                                       |
| Output                         | `api/<package-name>`                                  |
| Hosted API URL                 | `https://code.textmode.art/api/<package-name>`        |
| Member pages                   | Methods, properties, and accessors                    |
| Self-link stripping            | `full`                                                |
| Edit link on API pages         | Disabled (opt in per package with `editLink: true`)   |
| Sorting                        | Kind, instance-first, alphabetical (except documents) |
| API-link kinds                 | All supported reflection kinds                        |
| Required docstrings            | All supported reflection kinds                        |
| Required examples              | Functions, methods, and accessors                     |
| Example checks                 | Gallery, manifest, and sketch checks enabled          |
| Gallery source bases           | Hardcoded source bases rejected                       |

Configuration precedence is shared defaults, derived package metadata,
`textmode.docs.config.mjs`, then command-owned overrides such as `--out`,
strict checking, and watch mode. Use `--show-config` to inspect the effective
values and the origin of every setting.

The shared sorting policy groups API reflections by kind, lists instance members
before static members, and alphabetizes non-document reflections. A project can
override it with `typedoc.sort` when its API needs a different presentation.

## Commands

```text
textmode-docs check
textmode-docs build [--out <directory>]
textmode-docs watch [--out <directory>]
textmode-docs links add
textmode-docs api-check [--include-accessors]
```

- `check` renders to fresh temporary storage, treats TypeDoc and validation
  warnings as errors, validates routes, public API documentation, links, and
  enabled example policies, then removes the temporary output.
- `build` cleans and renders the configured output directory.
- `watch` performs an initial render and rebuilds through TypeDoc's watcher.
- `links add` derives current routes in temporary storage and idempotently
  inserts or updates JSDoc API links inside `sourceRoots`.
- `api-check` runs only public API documentation policy.
  `--include-accessors` adds accessors to policies that normally omit them.

Every command accepts `--cwd`, `--config`, `--show-config`, `--help`, and
`--version`. `build` and `watch` also accept `--out`. Unknown commands, flags,
missing values, and extra positional arguments are rejected.

Normal results are written to stdout and diagnostics to stderr. Exit status `0`
means success, `1` means documentation or content validation failed, and `2`
means invocation, configuration, dependency, input, or internal-tool failure.

## License

The `@textmode/docs` package is licensed under the [CC0 1.0 Universal](./LICENSE).

## Acknowledgements

- **[TypeDoc](https://typedoc.org/)**
    - The documentation generator this package orchestrates.
    - License: [Apache-2.0](https://github.com/TypeStrong/typedoc/blob/master/LICENSE).

- **[`typedoc-plugin-markdown`](https://typedoc-plugin-markdown.org/)**
    - Markdown output and the frontmatter and VitePress theme plugins used for API pages.
    - License: [MIT License](https://github.com/typedoc2md/typedoc-plugin-markdown/blob/main/LICENSE).

### Preserve published page dates

After generating documentation and applying all publishing transformations, reconcile the final Markdown against the previous published pages:

```sh
textmode-docs dates reconcile --baseline ./previous-api --target ./new-api
```

The command preserves `lastModified` when a page is unchanged, ignoring the date field itself. It assigns the current UTC date to changed pages, new pages, and unchanged pages without a previous date. Deleted pages are ignored. `--date YYYY-MM-DD` can supply a date for reproducible builds. Keep the baseline outside the target directory: TypeDoc cleans its output during generation.

### Example quality checks

`analyzeExampleSource(content, { title, fileName })` returns the line count, definite issues, review items, recognized defaults, and a conventional label declaration for runtime observation. The documentation check and workbench use the same analyzer. A clean result does not establish rendering, label appearance, interaction, or educational quality; inspect those in the target host.

`displayedRowLength(value, markup = true)` counts Unicode code points after removing recognized `fg`, `bg`, `inv`, `rot`, `fx`, and `fy` formatting tags. Pass `false` to count markup literally. It is a text-length helper; it does not account for glyph width, line breaks, or tab expansion.

`exampleLabelSchema` exposes the shared row limit, divider length, panel color, and palette used by the example tooling.
