import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

/**
 * Shared lint-staged configuration object type.
 */
export type LintStagedConfig = Record<string, string | string[]>;

/**
 * Shared lint-staged configuration that formats staged files via `textmode-release format-staged`.
 */
export const lintStagedConfig: LintStagedConfig = require('../../lint-staged.config.cjs') as LintStagedConfig;

export default lintStagedConfig;
