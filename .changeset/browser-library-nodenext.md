---
'@textmode/tsconfig': patch
---

Configure `@textmode/tsconfig/browser-library.json` with `module: "NodeNext"`, `moduleResolution: "NodeNext"`, and `allowImportingTsExtensions: false`. Published browser libraries now enforce explicit `.js` relative import specifiers during `textmode-types check` so unbundled `tsc` declarations resolve cleanly under both `bundler` and `NodeNext` consumers.
