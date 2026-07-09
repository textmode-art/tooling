# @textmode/tooling-scripts

Shared maintenance scripts and TypeDoc plugins for the textmode.js ecosystem.

This package collects the repository glue used by textmode.js libraries: Git
hook installation, dependency policy checks, API documentation checks, example
validation, and TypeDoc Markdown plugins for the public docs site.

## Installation

```bash
npm install -D @textmode/tooling-scripts typedoc typedoc-plugin-markdown typescript
```

Install only the peer tools used by your repository. For example, a package that
only uses `check-deps` does not need TypeDoc.

## Binaries

| Binary                    | Purpose                                                           |
| ------------------------- | ----------------------------------------------------------------- |
| `install-git-hooks`       | Installs shared hooks directly into Git's hooks directory         |
| `check-deps`              | Checks package dependencies against the bundled dependency policy |
| `textmode-add-api-links`  | Adds API reference `@see` links to source JSDoc                   |
| `textmode-check-api-docs` | Validates public API docs, examples, and API links                |
| `textmode-check-examples` | Validates example gallery metadata and sketch conventions         |

Example package scripts:

```json
{
	"scripts": {
		"prepare": "install-git-hooks",
		"check:deps": "check-deps",
		"check:api-docs": "textmode-check-api-docs",
		"check:examples": "textmode-check-examples"
	}
}
```

## Config Helper

Use `createConfig()` to define the docs tooling contract for a package:

```javascript
// scripts/textmode-docs.config.mjs
import { createConfig } from '@textmode/tooling-scripts/config';

export default createConfig({
	packageName: 'textmode.js',
	apiBaseUrl: 'https://code.textmode.art/api/textmode.js',
	entryPoints: [{ path: 'src/index.ts', tsconfig: 'tsconfig.json' }],
});
```

The helper validates required fields and fills in the default reflection kinds
used by the API documentation scripts.

## TypeDoc Plugins

| Export                                                                        | Purpose                                                           |
| ----------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `@textmode/tooling-scripts/typedoc-plugins/accessor-docs-normalizer/index.js` | Normalizes accessor comments for generated Markdown               |
| `@textmode/tooling-scripts/typedoc-plugins/all-member-pages-router/index.js`  | Creates focused method pages when owner pages would get too large |
| `@textmode/tooling-scripts/typedoc-plugins/api-frontmatter/index.js`          | Adds API metadata to generated page frontmatter                   |
| `@textmode/tooling-scripts/typedoc-plugins/include-code-examples/index.js`    | Removes gallery metadata from included example code fences        |
| `@textmode/tooling-scripts/typedoc-plugins/strip-api-self-links/index.js`     | Removes self links from generated API docs                        |

TypeDoc usage:

```json
{
	"plugin": [
		"typedoc-plugin-markdown",
		"@textmode/tooling-scripts/typedoc-plugins/api-frontmatter/index.js",
		"@textmode/tooling-scripts/typedoc-plugins/include-code-examples/index.js"
	]
}
```

The shared TypeDoc defaults and Prettier exclusions are also published as:

- `@textmode/tooling-scripts/typedoc.base.json`
- `@textmode/tooling-scripts/prettierignore`

## Repository Expectations

The API and example scripts are project-specific by design. They expect the
consuming repository to provide:

- a package docs config that can be imported by
  `src/scripts/lib/api-doc-links-config.mjs`;
- generated API Markdown routes under the configured API docs directory;
- public source entry points that TypeDoc can resolve;
- example gallery files and manifests when `textmode-check-examples` is used.

`check-deps` reads the dependency policy bundled with this package and compares
it to the current working directory's `package.json`.

## Maintainer Notes

Detailed notes for the TypeDoc plugins live next to each plugin:

- `src/typedoc-plugins/accessor-docs-normalizer/README.md`
- `src/typedoc-plugins/all-member-pages-router/README.md`
- `src/typedoc-plugins/api-frontmatter/README.md`
- `src/typedoc-plugins/include-code-examples/README.md`

Those files describe preserved output contracts and upgrade checks for TypeDoc
and `typedoc-plugin-markdown`.
