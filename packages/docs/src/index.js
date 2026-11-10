const CONFIG_MARKER = Symbol.for('@textmode/docs/config');

export { analyzeExampleSource, displayedRowLength } from './example-quality.mjs';
export { LABEL_SCHEMA as exampleLabelSchema } from './internal/lib/label-schema.mjs';
export { validateExamplesManifest } from './internal/lib/example-checks.mjs';

/**
 * Define project-specific documentation policy.
 *
 * @template {import('../index.d.ts').TextmodeDocsConfig} T
 * @param {T} config
 * @returns {T}
 */
export function defineDocs(config) {
	if (config === null || typeof config !== 'object' || Array.isArray(config)) {
		throw new TypeError('defineDocs expects a configuration object.');
	}

	Object.defineProperty(config, CONFIG_MARKER, {
		configurable: false,
		enumerable: false,
		value: true,
		writable: false,
	});

	return config;
}
