/**
 * Shared ESLint flat configuration preset for Node.js tooling packages.
 *
 * @packageDocumentation
 */

import type { Linter } from 'eslint';

import { createLintConfig } from './index.js';

/**
 * Default ESLint flat configuration for Node.js tooling repositories.
 */
const nodeConfig: Linter.Config[] = createLintConfig({ environment: 'node' });

export default nodeConfig;
