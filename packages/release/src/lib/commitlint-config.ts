import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

/**
 * Shared commitlint configuration object type.
 */
export type CommitlintConfig = Record<string, unknown>;

/**
 * Shared commitlint configuration extending `@commitlint/config-conventional`.
 */
export const commitlintConfig: CommitlintConfig = require('../../commitlint.config.cjs') as CommitlintConfig;

export default commitlintConfig;
