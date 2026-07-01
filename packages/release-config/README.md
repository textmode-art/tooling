# @textmode/release-config

Shared semantic-release configuration for the textmode.js ecosystem.

The config intentionally runs `@semantic-release/npm` twice: first with
`npmPublish: false` so semantic-release updates package metadata before the
build, then `@semantic-release/exec` runs `npm run build`, and finally
`@semantic-release/npm` publishes the built package.

Consumers should export `createReleaseConfig({ githubAssets })` from
`.releaserc.js` so each package can keep its own GitHub release artifacts.
