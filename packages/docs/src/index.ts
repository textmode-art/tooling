/**
 * Shared TypeDoc documentation generation, API policy checks, date reconciliation, and example validation for `textmode.js`.
 *
 * @packageDocumentation
 */

import {
	CONFIG_MARKER,
	type DocsChecks,
	type ExamplesPolicy,
	type LinkEntryPoint,
	type TextmodeDocsConfig,
} from './internal/config.js';

export {
	analyzeExampleSource,
	displayedRowLength,
	type AnalyzeExampleSourceOptions,
	type ExampleQualityResult,
	type ExampleSourceAnalysis,
	type LabelDeclarationInfo,
} from './example-quality.js';
export { LABEL_SCHEMA as exampleLabelSchema, type ExampleLabelSchema } from './internal/lib/label-schema.js';
export { validateExamplesManifest, type ValidateExamplesManifestOptions } from './internal/lib/example-checks.js';
export { reconcileDates, type ReconcileDatesOptions } from './internal/reconcile-dates.js';
export type { MemberPageKind, ReflectionKindName } from './internal/reflection-kinds.js';
export type { DocsChecks, ExamplesPolicy, LinkEntryPoint, TextmodeDocsConfig };

/**
 * Define project-specific documentation policy for `textmode.docs.config.mjs`.
 *
 * Accepts frozen objects and returns a marked shallow copy. The docs CLI validates
 * policy values when it loads the project configuration.
 *
 * @param config - Documentation configuration object.
 * @returns Marked configuration copy.
 * @throws {TypeError} If the supplied config is null, an array, or a primitive.
 * @example
 * ```ts
 * import { defineDocs } from '@textmode/docs';
 *
 * export default defineDocs({
 * 	entryPoints: ['src/index.ts'],
 * 	examples: false,
 * });
 * ```
 */
export function defineDocs<const T extends TextmodeDocsConfig>(config: T): T {
	if (config === null || typeof config !== 'object' || Array.isArray(config)) {
		throw new TypeError('defineDocs expects a configuration object.');
	}

	const marked = { ...config };
	Object.defineProperty(marked, CONFIG_MARKER, {
		configurable: false,
		enumerable: false,
		value: true,
		writable: false,
	});

	return marked;
}
