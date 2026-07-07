# @textmode/release-config

Shared semantic-release configuration for the textmode.js ecosystem.

This package keeps release behavior consistent across textmode.js libraries
while still letting each package decide which built files belong on its GitHub
release.

## Installation

```bash
npm install -D @textmode/release-config semantic-release
```

## Usage

```javascript
// .releaserc.js
import { createReleaseConfig } from '@textmode/release-config';

export default createReleaseConfig({
	githubAssets: ['dist/textmode.esm.js', 'dist/textmode.umd.js'],
});
```

For packages that do not attach release assets, use the default export:

```javascript
// .releaserc.js
export { default } from '@textmode/release-config';
```

## Release Flow

- `main` publishes stable releases.
- `beta` publishes prereleases.
- Conventional Commits drive release type.
- `docs`, `style`, `test`, and `chore` commits do not publish releases.
- Breaking changes publish major releases.
- `@semantic-release/release-notes-generator` creates release notes.
- `@semantic-release/github` creates GitHub releases with the configured assets.

The config intentionally runs `@semantic-release/npm` twice:

1. First with `npmPublish: false`, so semantic-release updates package metadata
   before the build.
2. Then `@semantic-release/exec` runs `npm run build`.
3. Finally with `npmPublish: true`, so the built package is published.

`@semantic-release/git` commits updated `package.json` and `package-lock.json`
metadata back to the release branch.

## API

| Export                  | Purpose                                                     |
| ----------------------- | ----------------------------------------------------------- |
| `default`               | Ready-to-use release config with no GitHub assets           |
| `createReleaseConfig()` | Builds a release config with package-specific GitHub assets |

## Notes

This config expects a package-level `build` script. Keep package-specific
artifact paths in the `githubAssets` array instead of forking the shared release
flow.
