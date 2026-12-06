---
'@textmode/tsconfig': minor
---

Normalize relative module specifiers in emitted declaration files during `textmode-types build`. Extensionless file imports, directory barrel imports, TypeScript source extensions, `declare module` augmentations, and `import(...)` type queries are rewritten to explicit ESM extensions (`.js`, `.mjs`, `.cjs`, `/index.js`) so libraries using `@textmode/tsconfig/browser-library.json` pass `NodeNext` declaration verification without adding `.js` extensions to `src/` imports. Also exports `rewriteDeclarationSpecifiers` and `normalizeDeclarationSpecifiers`.
