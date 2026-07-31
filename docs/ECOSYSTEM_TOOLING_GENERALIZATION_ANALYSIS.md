# textmode.js ecosystem tooling generalization analysis

Date: 2026-07-29

## Executive summary

The ecosystem already has the right foundation: formatting, commit policy,
TypeScript, release behavior, documentation support, and part of the Vitest
setup live in `textmode-tooling`. The remaining problem is not a lack of shared
packages. It is that the shared interface stops one layer too early. Individual
repositories still have to know command-line paths, task ordering, Vite/Rollup
details, TypeDoc plugin selection, ignore-file composition, and CI release
plumbing.

The highest-leverage next step is to deepen the existing tooling modules rather
than add more small constants packages. In practical terms:

1. Add a shared textmode library build helper that owns the ESM/UMD contract,
   output-specific minification, `textmode.js` externalization, aliases, and
   package-output verification.
2. Make one tooling manifest the source of truth for API documentation, with
   convention-derived defaults and semantic reflection policies instead of
   repeated TypeDoc bitmasks.
3. Put repeated command lines behind a `textmode` CLI, especially formatting,
   Markdown linting, documentation, package verification, and repository
   diagnostics.
4. Publish reusable GitHub workflows for the common npm check and
   semantic-release jobs.
5. Turn the shared configuration packages into tested contracts with fixture
   consumers before expanding their blast radius.
6. Keep WXT, the extension manifest, editor application build settings,
   Playwright scenarios, gallery/OG generation, and project architecture rules
   local.

The clearest immediate opportunities are supported by multiple consumers:

- Five library Vite configurations implement the same distribution contract in
  353 lines while disagreeing on important minification details.
- Four add-ons carry byte-identical 75-line CI workflows.
- Five libraries carry 98 lines of near-identical documentation-tool config.
- Five libraries repeat the same formatting, Markdown, documentation, Git hook,
  build, and check scripts in `package.json`.
- Two shader projects implement the same GLSL minification concern separately.
- Seven consumer repositories use the shared Git hooks, but the installed
  pre-push policy assumes the library-specific `dev -> beta -> main` release
  model.

This report recommends capability-based modules—browser library, application
source, Node tooling, published package, shader assets—not project-named
presets. There should be no `wxt`, `editor`, `figlet`, or `filters` branch in
shared tooling.

## Scope and method

The analysis covered the current working copies of:

- `textmode.js-dev`
- `textmode.export.js`
- `textmode.figlet.js`
- `textmode.filters.js`
- `textmode.synth.js`
- `browser-extensions`
- `editor.textmode.art`
- `textmode-tooling`

The review compared:

- package metadata, scripts, dependency versions, and shared-package adoption;
- TypeScript, ESLint, Prettier, Markdownlint, Vitest, Vite, WXT, Playwright, and
  TypeDoc configuration;
- local build/documentation helper code;
- Git hooks, Dependabot configuration, CI, deploy, and release workflows;
- the implementation and test surface of every package in `textmode-tooling`.

Generated `dist`, `api`, `.output`, and `node_modules` content was excluded
except where a lockfile was useful for checking dependency behavior.

## Current project archetypes

| Repository            | Runtime/output                                                              | Shared-tooling role                                                               | Configuration that is inherently local                                             |
| --------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `textmode.js-dev`     | Zero-runtime-dependency browser library; ESM, UMD, declarations; WebGL/GLSL | Full library consumer and de facto integration test bed for documentation tooling | Public entry points, shader ABI, version define, test lane partitioning            |
| `textmode.export.js`  | Side-effectful add-on; ESM, UMD, declarations; CSS-in-JS bundle             | Full library consumer except shared Vitest helper                                 | CSS injection and media dependencies                                               |
| `textmode.figlet.js`  | Side-effectful add-on; ESM, UMD, declarations                               | Full library consumer                                                             | FIGlet-specific tests and examples                                                 |
| `textmode.filters.js` | Shader add-on; ESM, UMD, declarations                                       | Full library consumer except shared Vitest helper                                 | Filter shaders and their public uniforms                                           |
| `textmode.synth.js`   | Side-effectful add-on; ESM, UMD, declarations                               | Full library consumer                                                             | Synth test taxonomy and public bootstrap semantics                                 |
| `browser-extensions`  | WXT multi-browser extension                                                 | Formatting, commit, hooks, and partial ESLint consumer                            | WXT config, browser manifests, store targets, browser builds, extension boundaries |
| `editor.textmode.art` | React/Vite/Tailwind web application                                         | Formatting, commit, Markdown, TypeScript, Vitest, and hooks consumer              | React/Tailwind Vite config, editor type extraction, gallery/OG generation, deploy  |
| `textmode-tooling`    | pnpm workspace of published config and helper packages                      | Source of shared policy                                                           | Package publishing and its own fixture tests                                       |

This classification matters. The five libraries share a real distribution
seam. The extension and editor share ecosystem policy but do not share the
library distribution contract. Trying to make one Vite or build preset cover
all seven consumers would produce a shallow module with project flags.

## What is already generalized well

The following modules pass the deletion test: removing one would reintroduce
meaningful policy into several repositories.

- `@textmode/prettier-config` owns one formatting policy.
- `@textmode/commitlint-config` owns commit vocabulary and header constraints.
- `@textmode/release-config` owns branch semantics and semantic-release plugin
  ordering, and derives GitHub assets from `package.json#exports`.
- `@textmode/tsconfig` owns strict compiler defaults and declaration presets.
- `@textmode/markdownlint-config` owns Markdown rule policy and brand casing.
- `@textmode/tooling-scripts` owns complex TypeDoc plugins, API documentation
  analysis, example checks, and hook installation.
- `@textmode/vitest-config` already gives the core, figlet, synth, and editor a
  common composition interface.

The direction is therefore sound. The recommendations below extend these seams
instead of replacing them with copied templates.

## Evidence of duplication and drift

### Library bundling is duplicated and behaviorally inconsistent

The five library `vite.config.ts` files total 353 lines. All of them encode some
or all of this contract:

- entry at `src/index.ts`;
- a source alias for the package's own name;
- example gallery dev-server opening;
- ESM and UMD outputs under `dist`;
- `textmode.js` as an external for add-ons;
- a `textmode` UMD global mapping;
- esbuild followed by Terser;
- debugger/comment removal;
- bundle tree-shaking.

The repeated implementations have already diverged:

| Concern                                                 | Core          | Export           | Figlet           | Filters           | Synth           |
| ------------------------------------------------------- | ------------- | ---------------- | ---------------- | ----------------- | --------------- |
| Output-specific Terser policy                           | Yes           | No               | Yes              | No                | No              |
| ESM-only `module`, `unsafe`, and top-level optimization | Yes           | No               | Yes              | Applied globally  | No              |
| Tree-shake preset                                       | `recommended` | `smallest`       | `recommended`    | Vite default      | `smallest`      |
| `moduleSideEffects` explicit                            | `true`        | No               | `true`           | No                | No              |
| Property mangling                                       | `_` prefix    | Disabled         | `_` prefix       | `_`/`$` prefix    | Disabled        |
| UMD global name style                                   | `textmode`    | `TextmodeExport` | `TextmodeFiglet` | `textmodeFilters` | `TextmodeSynth` |
| `emptyOutDir` explicit                                  | Yes           | No               | Yes              | Yes               | No              |

These differences are not merely stylistic. Minifier module mode, unsafe
optimizations, property mangling, and module side-effect policy can change the
runtime behavior of a UMD build. The shared implementation should preserve
current public names initially, but it should make the safety contract
consistent and test both formats.

A capability-driven helper could reduce a normal add-on config to approximately:

```ts
import { defineTextmodeLibrary } from '@textmode/vite-config';

export default defineTextmodeLibrary({
	globalName: 'TextmodeFiglet',
});
```

The helper can derive package name, version, output stem, entry point,
`textmode.js` externalization, and release outputs from `package.json`. A plugin
such as CSS injection remains a normal Vite plugin passed by the consumer; it
does not justify an export-specific preset.

The helper's interface should describe stable distribution facts, not expose
every Rollup/Terser knob. If every current config field becomes an option, the
new module will only relocate the duplication.

### GLSL build logic has two implementations

`textmode.js-dev` contains an approximately 864-line GLSL Vite module with:

- include expansion and dependency tracking;
- hot-update invalidation;
- symbol discovery, preservation, and deterministic renaming;
- shader/host-code identifier coordination;
- segmented minification and module generation.

`textmode.filters.js` contains a separate 152-line plugin that:

- recognizes shader assets;
- maintains its own preserved built-in list;
- invokes the same `@mapwhit/glsl-minify` dependency;
- falls back to unminified source on failure;
- emits the shader as an ES module.

This is a real seam because there are two production adapters today. Extract a
generic `@textmode/vite-plugin-glsl` implementation with capability-level
options such as source roots, include roots, public symbols, and host-identifier
coordination. Do not add `core: true` or `filters: true`.

The shared module should own:

- extension and query handling;
- path normalization;
- the canonical GLSL built-in preserve set;
- minifier creation and fallback behavior;
- include graph and Vite watch integration;
- deterministic symbol mapping;
- emitted module construction.

Public shader ABI symbols remain local data supplied by a consuming project.
If host TypeScript rewriting proves unique to the core after extraction, keep a
small core-local Vite plugin that composes the shared GLSL transform rather than
adding a core mode.

### Documentation has two overlapping configuration interfaces

Each library currently declares documentation information twice:

1. `package.json#typedocOptions` controls TypeDoc output and textmode plugins.
2. `textmode.tooling.config.mjs` controls API checks, links, examples, and
   reflection policy.

The five tooling config files total 98 lines. Four repeat:

- package name;
- `https://code.textmode.art/api/<package-name>`;
- `api/<package-name>`;
- `src/index.ts`;
- `tsconfig.json`;
- `namespaceExportsOnly: false`;
- unions of `ReflectionKind.Function`, `Method`, and optionally `Accessor`.

The config helper already derives `apiDocsDir` when omitted, but every consumer
still supplies it. The API base URL and primary entry point are equally
derivable for the standard library shape.

Replace numeric/TypeDoc-specific reflection policy at the external seam with
semantic vocabulary:

```js
export default defineTextmodeDocs({
	checkExamples: true,
	document: ['functions', 'methods', 'accessors'],
});
```

The implementation can translate that policy to TypeDoc reflection kinds. Only
the core should need to declare its additional entry point and source roots.

TypeDoc supports option files with `extends`, so a local `typedoc.json` can
contain only project data while inheriting the shared base. Better still, a
`textmode docs build|check|watch` command can synthesize TypeDoc options from
the same tooling manifest and remove direct
`./node_modules/@textmode/tooling-scripts/src/...` paths from package scripts.
See the official [TypeDoc configuration documentation](https://typedoc.org/documents/Options.Configuration.html).

Validation also drifts:

- Core and export run TypeDoc with warnings treated as errors during `check`.
- Figlet, filters, and synth expose `build:docs` but do not run the equivalent
  TypeDoc validation in `check`.

One docs command should make build and validation semantics identical for every
published library.

### Package scripts repeat implementation knowledge

The five libraries repeat long forms of:

- `format` and `check:format`, including a dependency-internal ignore path;
- `lint` with a dependency-internal ESLint config path;
- `lint:md` and `lint:md:fix` with a package JSON pointer;
- `build:bundle`, `build:types`, and `build`;
- `check:types`;
- `docs:links:add`, `check:api-docs`, and `check:examples`;
- `dev:docs` and `build:docs`;
- `prepare: install-git-hooks`;
- near-identical `lint-staged` commands;
- ordered `check` pipelines.

The dependency path is part of the consumer's interface today. That is an
implementation leak: moving `prettierignore` or a TypeDoc base inside
`@textmode/tooling-scripts` breaks every repository even if the public
capability did not change.

Add a single binary with stable subcommands:

```text
textmode format
textmode format --check
textmode lint markdown
textmode lint markdown --fix
textmode docs check
textmode docs build
textmode docs watch
textmode package check
textmode repo doctor
textmode hooks install
```

Project `check` scripts should remain the orchestration point for genuinely
different work. The CLI should not grow a universal project-type switch. It can
provide a shared base task, while repositories append project-specific checks
such as extension boundary validation or editor OG rendering.

### Prettier and Markdownlint share rules but not invocation

The packaged Prettier ignore file is explicitly referenced by the five
libraries. The editor references both the packaged ignore and a local ignore.
The extension references only its local ignore, so Markdown and shader handling
does not follow the same path as the libraries.

Prettier has no native cross-package ignore inheritance equivalent to TypeScript
`extends`. The CLI should combine the packaged ignores with an optional local
`.prettierignore`, keeping generated/project-specific paths local.

Each Markdown-enabled consumer embeds a 15–20 line
`package.json#markdownlint-cli2` block. Almost all fields are identical; only
ignore lists differ. Move the shared CLI options—globs, formatter, fix mode,
base rules, and common generated paths—next to the shared rules. Let consumers
add only local ignores. `markdownlint-cli2` supports JavaScript configuration
files and shared rule `extends`; see its
[configuration documentation](https://github.com/DavidAnson/markdownlint-cli2#configuration).

### ESLint needs composable capability presets

The current default is a good browser-library preset:

- browser globals;
- source-only globs;
- TypeScript and JavaScript recommended rules;
- JSDoc rules tuned for public library source.

It is not a general ecosystem preset:

- The extension has to add scripts/tests, Node globals, Chrome globals, and
  relaxed TypeScript rules.
- The editor does not consume `@textmode/eslint-config`; it reconstructs the
  JavaScript/TypeScript baseline and adds a local architecture rule.
- Library package scripts pass the shared config's physical file to ESLint's
  `--config` flag.

ESLint's documented shareable-config interface is to import a package from a
local `eslint.config.js`; the official documentation explicitly says shareable
configs cannot be consumed through `--config`. See
[ESLint shareable configurations](https://eslint.org/docs/latest/extend/shareable-configs).

Publish composable, capability-based exports:

- default/browser-library: browser source plus public JSDoc policy;
- browser-application: browser source without public-library JSDoc assumptions;
- node-tooling: config files and scripts with Node globals;
- tests: test files and the selected test globals.

Then:

- add-ons can use a one-line local re-export or a short composition file;
- the extension can combine browser-application, node-tooling, and tests while
  retaining Chrome globals locally;
- the editor can combine browser-application, node-tooling, and tests while
  retaining its `no-restricted-imports` architecture rule locally.

This removes duplicated baselines without centralizing application
architecture.

### TypeScript presets mix platform capabilities

`@textmode/tsconfig/base.json` currently includes:

- DOM libraries;
- `vite/client`;
- Node ambient types;
- strict and bundler settings.

That is convenient but makes the base interface broader than every consumer.
Browser libraries should not silently gain Node globals, while Node tooling
does not need DOM types. Split policy from platform capability:

- `strict.json`: target/module/module-resolution and strictness only;
- `browser.json`: DOM libraries and browser/Vite types;
- `node.json`: Node types for scripts and configuration;
- `browser-library.json`: browser plus declaration-build defaults;
- `typecheck.json`, `build.json`, and `dist.json`: task overlays.

These are capability presets, not project presets. TypeScript resolves extended
configs from npm packages, and child `include`/`exclude` values replace the
base, as documented in the official
[TSConfig `extends` reference](https://www.typescriptlang.org/tsconfig/extends.html).

Three add-ons already have effectively identical `tsconfig.json` files.
`textmode.export.js` differs only for a local declaration shim and test
exclusion. The core's separate typecheck/build/dist configs are a useful model:
generated declaration checking should become a shared published-package
contract rather than core-only behavior.

The WXT extension should continue to extend its generated WXT config. A
repository doctor can compare its strictness to ecosystem policy without
replacing WXT's generated TypeScript contract.

### Vitest sharing is useful but its contract is under-tested

The shared helper is used by core, figlet, synth, and editor. It successfully
centralizes `jsdom`, globals, coverage wiring, project composition, and the `@`
alias. The extension's 15-line config is also structurally compatible.

Recommended refinements:

- add `root` to the explicit interface so behavior does not depend on the shell
  working directory;
- type coverage and project options against Vitest's public types instead of
  `Record<string, unknown>`;
- add fixture tests for single-project, multi-project, Node, DOM, setup-file,
  plugin, alias, and coverage composition;
- let the extension adopt it for the generic Vitest concern while keeping its
  WXT/browser build configuration local.

Do not centralize test file taxonomy, coverage thresholds, or setup mocks. Those
describe project behavior rather than ecosystem policy.

### Release configuration is shared but expressed two ways

Core, export, and figlet use:

```json
"release": {
	"extends": "@textmode/release-config"
}
```

Filters and synth use local `.releaserc.js` files solely to list two bundle
assets. The current shared release config already derives those JavaScript
assets from `package.json#exports`, so the local files are redundant and can
use the same package JSON declaration as the other libraries.

This is a low-risk first migration. semantic-release officially supports
shareable configurations through `extends`; see
[semantic-release configuration](https://semantic-release.gitbook.io/semantic-release/usage/configuration).

### CI is the largest byte-for-byte duplication

The CI workflows in export, figlet, filters, and synth are byte-identical: 75
lines each, or 300 lines total. Core has the same job structure with an older
checkout action reference. All five:

- trigger on `dev`, `beta`, and `main`;
- run `npm ci` and `npm run check` on Node 24;
- release pushes to `beta` or `main` on Node 22;
- use the `npm-publish` environment and OIDC permissions;
- invoke semantic-release with hooks disabled.

Host reusable workflows in `textmode-tooling`:

- `npm-check.yml`: checkout, setup Node/npm cache, install, and run the
  repository's `check`;
- `npm-release.yml`: checkout full history, setup Node, install, and run
  semantic-release with the required permissions/environment.

Each repository must retain its event triggers, permissions, concurrency group,
and a thin caller. GitHub supports calling a workflow in another repository by
owner/repository/path and recommends pinning by commit SHA for the strongest
stability and security. See
[GitHub's reusable workflow documentation](https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows).

Do not force the editor deploy or extension build matrix through these
workflows. They can call the generic check workflow only if doing so stays
simple; their Playwright artifact and browser-store behavior remains local.

Dependabot is different: GitHub requires `.github/dependabot.yml` in each
repository and does not provide cross-repository `extends`. The eight identical
copies can be generated and drift-checked by tooling, but cannot be eliminated
through an npm package or reusable workflow. Prefer a small required local file
over a custom abstraction that is harder to understand than the YAML.

### Git hooks over-centralize branch policy

`install-git-hooks` provides valuable locality for commit message and staged
format checks. The current implementation also copies a fixed pre-push hook
that blocks `dev`, `beta`, and `main` and tells every repository to promote
`dev -> beta -> main`.

That policy is accurate for published libraries, but it is installed in the
extension and editor as well. The editor CI, for example, follows a different
main/master application workflow. This is a case where generalization has
crossed the wrong seam.

Refactor hook installation into:

- universal hooks: commitlint and staged formatting;
- declarative protected-branch data supplied by a repository or omitted;
- no project-name or project-type conditionals;
- an early exit in CI and when hook installation is explicitly disabled;
- a neutral source directory name instead of the historical `src/husky`.

The branch list is legitimate local policy data. The implementation of safely
installing, marking, updating, and testing hooks remains shared.

### The tooling workspace needs stronger self-verification

Current coverage is not proportionate to the blast radius:

- Only release config, design system, and hook installation have substantive
  tests.
- ESLint, Prettier, TypeScript, Markdownlint, and Vitest packages have no
  consumer contract fixtures.
- The TypeScript package's check parses only `base.json`, not every exported
  config.
- The Markdownlint package's check is a no-op message.
- `@textmode/tooling-scripts` has tests, but its package `check` script does not
  run them.
- Root CI runs `pnpm run check`; root `check` runs recursive package checks but
  not the separate root `test` script. Consequently, the hook tests are not
  part of the CI path.

Before moving more behavior into tooling:

1. Make `pnpm run check` include all tests.
2. Add fixture consumers that install each published package exactly as an
   external repository would.
3. Run ESLint, Prettier, Markdownlint, TypeScript, Vitest, Vite, TypeDoc, and
   semantic-release config resolution against those fixtures.
4. Test package `exports`, not internal source paths.
5. Build representative pure, side-effectful, shader, and CSS-injected
   libraries and execute both ESM and UMD outputs.

The interface is the test surface. Tests in `textmode.js-dev` that directly
import internal TypeDoc plugin files should move with the implementation into
`textmode-tooling`, leaving a smaller end-to-end docs contract test in the core.

### Shared-tooling dependencies are versioned and adopted unevenly

Examples from the current manifests:

- Filters uses `@textmode/tooling-scripts` `^0.3.6`; most other consumers use
  `^0.3.9`.
- Markdownlint CLI ranges span `^0.22.1` to `^0.23.2`.
- The extension uses TypeScript 5.9 while the core, add-ons, editor, and tooling
  use TypeScript 6.0.
- ESLint versions span 10.4–10.7.
- Some consumers install all shared config packages; others reconstruct a
  baseline locally.

Also, `@textmode/tooling-scripts` combines hooks, documentation commands, and
TypeDoc plugins under mandatory TypeDoc/TypeScript peer dependencies. The
extension uses it only for hooks but still participates in that peer contract.
Either mark documentation peers optional with clear runtime errors in docs
commands, or split heavyweight docs implementation from the hook/CLI core.

After the interfaces stabilize, consider a coherent suite facade:

```text
@textmode/tooling/eslint
@textmode/tooling/prettier
@textmode/tooling/vitest
@textmode/tooling/vite
@textmode/tooling/docs
@textmode/tooling/tsconfig/browser-library.json
```

Existing packages can forward to those exports during migration. The goal is
one compatible release train and fewer consumer dev-dependency entries, not a
monolith that installs every optional tool in every application.

## Recommended target modules

| Module/interface                             | Behavior hidden behind it                                                                                         | Consumers                                             | Priority |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | -------- |
| `defineTextmodeLibrary()`                    | ESM/UMD build, safe per-format minification, names, externals, globals, outputs, example dev defaults             | Core + four add-ons                                   | P0       |
| `textmode package check`                     | Export target existence, declaration consumption, ESM import, UMD global, side-effect registration, pack contents | Core + four add-ons                                   | P0       |
| `defineTextmodeDocs()` and `textmode docs`   | TypeDoc bases/plugins, reflection policy, warnings, API/example/link checks                                       | Core + four add-ons                                   | P0       |
| Tooling fixture suite                        | Tests every exported config and binary as a consumer                                                              | All                                                   | P0       |
| Reusable npm check/release workflows         | Node setup, cache, install, check, release                                                                        | Core + four add-ons; optional generic check elsewhere | P1       |
| `@textmode/vite-plugin-glsl`                 | Shader loading, includes, HMR, preservation, minification, module emission                                        | Core + filters                                        | P1       |
| `textmode format` / `textmode lint markdown` | Packaged ignores, local-ignore merge, Markdown CLI options                                                        | All non-tooling consumers                             | P1       |
| ESLint capability exports                    | Browser library, browser app, Node tooling, tests                                                                 | All                                                   | P1       |
| TypeScript capability presets                | Strict policy separated from browser/Node/declaration capabilities                                                | All                                                   | P1       |
| Configurable hook installer                  | Universal hooks plus local protected-branch data; CI opt-out                                                      | All                                                   | P1       |
| Improved `defineTextmodeProject()`           | Root-safe, strongly typed Vitest composition                                                                      | Core, figlet, synth, editor, extension                | P2       |
| Coherent `@textmode/tooling` facade          | One version train and fewer direct config dependencies                                                            | All                                                   | P2       |
| Generated host-required files                | Dependabot/community-file synchronization only                                                                    | All                                                   | P3       |

## One manifest, but not one project profile

Several shared commands need the same facts. A small root manifest can be the
external seam:

```js
import { defineTextmodeProject } from '@textmode/tooling';

export default defineTextmodeProject({
	library: {
		globalName: 'TextmodeFiglet',
	},
	docs: {
		checkExamples: true,
		document: ['functions', 'methods', 'accessors'],
	},
	git: {
		protectedBranches: ['dev', 'beta', 'main'],
	},
});
```

This is not a `project: "figlet"` or `project: "wxt"` switch. Each key activates
an independently reusable capability:

- Applications omit `library` and `docs`.
- A future non-textmode browser library can still use the build capability.
- The extension keeps `wxt.config.ts` and may declare only Git policy.
- The editor keeps its Vite and Playwright setup and may declare only generic
  policy.

Defaults should come from observable conventions:

- package name/version/exports from `package.json`;
- entry point `src/index.ts` when it exists;
- docs directory and base URL from package name;
- add-on externalization from a `textmode.js` peer dependency;
- local ignores from standard filenames.

Configuration should be required only for public contract data that cannot be
safely inferred, such as a UMD global name, nonstandard entry point, public
shader symbols, or protected branches.

## What should remain local

The following items either have one consumer, encode product behavior, or are
required by a hosting/build platform. Moving them would create hypothetical
seams or project-specific flags:

- `browser-extensions/wxt.config.ts`;
- extension manifests, store links/IDs, bundled fonts, Opera zip naming, and
  Firefox validation;
- `browser-extensions/scripts/check-boundaries.mjs`;
- extension Playwright test directory, worker policy, and WXT E2E mode;
- `editor.textmode.art/vite.config.ts` with React, Tailwind, env prefixes, CORS,
  and HTML input;
- editor type extraction, gallery pages, OG generation, and OG Playwright
  configuration;
- editor deploy workflow;
- editor's architecture-specific restricted import rule;
- each repository's test globs, setup files, coverage thresholds, and runtime
  mocks;
- CSS injection until a second library needs the same packaging behavior;
- exact public entry points, UMD globals, side-effect metadata, and public
  shader ABI symbols;
- source aliases that are genuinely specific rather than conventional `@`;
- generated WXT TypeScript config;
- repository event triggers, environments, and permissions in thin CI callers;
- Dependabot files required by GitHub.

The rule is simple: share implementation and stable policy; keep product
contract data and platform adapters local.

## Migration plan

### Phase 0: lock down current contracts

1. Make all `textmode-tooling` tests part of `pnpm run check` and CI.
2. Add fixture consumers for:
    - a plain add-on;
    - a side-effectful add-on;
    - a shader add-on;
    - a CSS-injected add-on;
    - the core's multi-entry docs shape;
    - a browser application with Node scripts.
3. Record bundle filenames, package exports, UMD globals, side-effect
   registration, declaration entry points, and representative bundle sizes.
4. Execute every UMD bundle in an isolated VM with a fake `textmode` global and
   import every ESM bundle.

This phase is required before normalizing Terser or tree-shaking. Current
differences may hide compatibility constraints.

### Phase 1: low-risk deletion of repeated configuration

1. Replace filters/synth `.releaserc.js` with the existing shared release
   `extends` form.
2. Add `textmode docs` and migrate repeated TypeDoc command lines.
3. Derive standard docs config fields and replace reflection bitmasks with
   semantic names.
4. Add shared Markdownlint CLI options and formatting ignore composition.
5. Publish reusable npm check/release workflows and migrate one add-on first.
6. Add `textmode repo doctor` to report config/version drift without rewriting
   files.

Use figlet as the first plain-library canary. It has tests, documentation,
examples, and the cleanest format-specific Vite implementation.

### Phase 2: centralize the library build contract

1. Implement `defineTextmodeLibrary()` with contract fixtures.
2. Migrate figlet and compare both formats byte-for-behavior, not byte-for-byte.
3. Migrate synth and export to cover side effects and CSS injection.
4. Extract the GLSL module and migrate filters.
5. Migrate the core last because it has multi-entry types, version injection,
   property mangling, and host/shader identifier coordination.
6. Add `textmode package check` to every library's `check` and `prepack`.

### Phase 3: align policy composition

1. Split ESLint into capability exports and move consumers to local flat-config
   composition.
2. Split TypeScript strict/platform/task presets.
3. Make hook branch protection declarative and skip installation in CI.
4. Improve and adopt the Vitest helper in the extension.
5. Introduce a coherent suite facade only after the submodule interfaces are
   stable.

### Phase 4: remove migration compatibility

1. Deprecate old package subpaths and direct `node_modules` paths.
2. Remove forwarding packages only after all repositories are migrated.
3. Group ecosystem dependency updates and run all fixture consumers against
   release candidates.

## Acceptance criteria

The generalization is successful when:

- a normal add-on owns no Rollup/Terser details;
- all published libraries produce and execute the same named ESM/UMD artifacts
  as before;
- all published declaration entry points typecheck from a clean consumer;
- all library docs use one warning/error policy;
- no package script refers to an internal file under
  `node_modules/@textmode/*/src`;
- apps can use formatting/lint/test policy without installing or configuring
  library documentation/build features;
- WXT and editor-specific behavior has not entered shared-tooling conditionals;
- the shared pre-push hook does not assume a release branch model unless that
  model is declared;
- every exported config and binary has a fixture contract test in CI;
- updating a shared workflow, minifier policy, or docs plugin is tested once in
  tooling and adopted through a versioned interface;
- deleting a shared module would reintroduce substantial behavior in at least
  two consumers.

## Expected configuration reduction

Without counting generated files or package-lock changes, the first three
phases should remove or sharply reduce:

- approximately 300 lines of duplicated add-on CI;
- most of 353 lines of library Vite configuration;
- most of 98 lines of documentation-tool manifests;
- two redundant release config files;
- repeated Markdownlint option blocks across six repositories;
- repeated format/docs/lint/build command implementation in five libraries;
- one of the two GLSL implementations and its duplicate symbol policy;
- duplicated ESLint baseline setup in the extension/editor;
- direct dependency-internal paths from package scripts.

The larger benefit is not line count. It is locality: format behavior, docs
validation, package output safety, minifier changes, and CI release behavior
each become one tested change behind one stable interface.
