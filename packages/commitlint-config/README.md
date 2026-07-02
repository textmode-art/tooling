# @textmode/commitlint-config

Shared commitlint configuration for the textmode.js ecosystem.

This package keeps Conventional Commit types consistent across textmode.js
libraries while leaving subject wording flexible enough for creative project
names, sketches, and release notes.

## Installation

```bash
npm install -D @textmode/commitlint-config @commitlint/cli
```

## Usage

```javascript
// commitlint.config.js
export { default } from '@textmode/commitlint-config';
```

With Husky, wire commitlint into `.husky/commit-msg`:

```sh
npx commitlint --edit "$1"
```

## What It Includes

- Extends `@commitlint/config-conventional`.
- Allows the commit types used across textmode.js packages: `feat`, `fix`,
  `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, and
  `revert`.
- Disables `subject-case`, so titles can keep library names and prose casing.
- Enforces a `100` character commit header limit.

## Notes

Commitlint validates commit shape. Release behavior is still controlled by each
package's semantic-release configuration, such as `@textmode/release-config`.
