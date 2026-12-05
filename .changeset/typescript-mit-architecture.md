---
'@textmode/build': minor
'@textmode/docs': minor
'@textmode/lint': minor
'@textmode/release': minor
'@textmode/tsconfig': minor
---

Migrate all packages to strict TypeScript with generated declarations and TypeDoc documentation, relicense under MIT, set `engines.node` to `^24.15.0 || >=26.0.0`, and harden CLI, config, and packaging contracts:

- `@textmode/build`: fix scoped package output filenames, add configurable library options, fix GLSL directory containment check, and stop packing internal ambient `.d.ts` files.
- `@textmode/docs`: integrate `dates reconcile` into unified CLI parsing, avoid mutating frozen configs in `defineDocs`, replace internal `source.parseDiagnostics` access with public TypeScript APIs, and properly escape RegExp metacharacters in `strip-api-self-links`.
- `@textmode/lint`: export `@textmode/lint/node` and `createLintConfig`, add zero-config ESLint fallback, fix CLI flag forwarding, and ignore nested `**/node_modules/**` in `markdownlint-cli2.jsonc`.
- `@textmode/release`: install portable Git hooks via `textmode-release hook`, remove import-time filesystem reads from `releaseConfig`, make `createReleaseConfig` build and git asset commands configurable, and fix `installGitHooks` exit status handling.
- `@textmode/tsconfig`: add complete npm metadata and programmatic TypeScript exports, verify declarations under both `bundler` and `NodeNext` resolution, and discover both `test/` and `tests/`.
