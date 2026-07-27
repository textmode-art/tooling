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

```json
{
	"commitlint": {
		"extends": ["@textmode/commitlint-config"]
	}
}
```

The `install-git-hooks` binary from `@textmode/tooling-scripts` installs a managed
`commit-msg` hook that runs commitlint automatically; no manual hook wiring is needed.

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
