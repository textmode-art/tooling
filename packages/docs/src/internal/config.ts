import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import type { MemberPageKind, ReflectionKindName } from './reflection-kinds.js';

export const CONFIG_MARKER = Symbol.for('@textmode/docs/config');

/**
 * Entry point definition for JSDoc API-link verification and insertion.
 */
export interface LinkEntryPoint {
	/** Entry point path relative to the project root. */
	path: string;
	/** Optional TypeScript config override relative to the project root. */
	tsconfig?: string;
	/** When `true`, restrict processing to exported namespace reflections. */
	namespaceExportsOnly?: boolean;
}

/**
 * Reflection kinds checked for API links, docstrings, and `@example` tags.
 */
export interface DocsChecks {
	/** Reflection kinds that require a hosted API reference link. */
	apiLinks?: ReflectionKindName[];
	/** Reflection kinds that require a JSDoc docstring. */
	docstrings?: ReflectionKindName[];
	/** Reflection kinds that require at least one `@example` tag. */
	examples?: ReflectionKindName[];
}

/**
 * Policy options controlling example gallery validation.
 */
export interface ExamplesPolicy {
	/** Reject hardcoded `data-source-base` attributes in `examples/index.html`. Defaults to `true`. */
	forbidGallerySourceBase?: boolean;
}

/**
 * Project-level documentation configuration accepted by `defineDocs`.
 */
export interface TextmodeDocsConfig {
	/** TypeDoc entry points relative to the project root. Defaults to `['src/index.ts']`. */
	entryPoints?: string[];
	/** Entry points scanned for JSDoc API-link checks and insertions. */
	linkEntryPoints?: LinkEntryPoint[];
	/** Source root directories eligible for `links add` edits. */
	sourceRoots?: string[];
	/** Output directory for generated API Markdown. Defaults to `api/<package-name>`. */
	outputDir?: string;
	/** Base URL for hosted API documentation links. */
	apiBaseUrl?: string;
	/** TypeScript config path relative to the project root. Defaults to `'tsconfig.json'`. */
	tsconfig?: string;
	/** Member kinds rendered on dedicated pages. Defaults to `['method', 'property', 'accessor']`. */
	memberPageKinds?: MemberPageKind[];
	/** Mode for stripping self-referential hosted API links (`'minimal'` or `'full'`). Defaults to `'full'`. */
	stripApiSelfLinks?: 'minimal' | 'full';
	/** Whether VitePress `editLink` is enabled in generated frontmatter. Defaults to `false`. */
	editLink?: boolean;
	/** API documentation coverage rules. */
	checks?: DocsChecks;
	/** Example sketch validation policy, or `false` to disable example checks. */
	examples?: false | ExamplesPolicy;
	/** Additional TypeDoc options not owned by `@textmode/docs`. */
	typedoc?: Record<string, unknown>;
}

export interface ResolvedLinkEntryPoint {
	path: string;
	tsconfig: string;
	namespaceExportsOnly: boolean;
}

export interface ResolvedDocsConfig {
	projectRoot: string;
	configPath: string | null;
	packageJsonPath: string;
	packageName: string;
	packageDescription: string;
	entryPoints: string[];
	linkEntryPoints: ResolvedLinkEntryPoint[];
	sourceRoots: string[];
	outputDir: string;
	apiBaseUrl: string;
	tsconfig: string;
	memberPageKinds: MemberPageKind[];
	stripApiSelfLinks: 'minimal' | 'full';
	editLink: boolean;
	checks: {
		apiLinks: ReflectionKindName[];
		docstrings: ReflectionKindName[];
		examples: ReflectionKindName[];
	};
	examples: false | { forbidGallerySourceBase: boolean };
	typedoc: Record<string, unknown>;
	origins: Record<string, unknown>;
}

const TOP_LEVEL_KEYS = new Set([
	'entryPoints',
	'linkEntryPoints',
	'sourceRoots',
	'outputDir',
	'apiBaseUrl',
	'tsconfig',
	'memberPageKinds',
	'stripApiSelfLinks',
	'editLink',
	'checks',
	'examples',
	'typedoc',
]);
const CHECK_KEYS = new Set(['apiLinks', 'docstrings', 'examples']);
const EXAMPLE_KEYS = new Set(['forbidGallerySourceBase']);
const LINK_ENTRY_POINT_KEYS = new Set(['path', 'tsconfig', 'namespaceExportsOnly']);
const REFLECTION_KINDS = new Set([
	'class',
	'interface',
	'typeAlias',
	'enum',
	'variable',
	'function',
	'method',
	'accessor',
	'property',
]);
const MEMBER_PAGE_KINDS = new Set(['method', 'property', 'accessor']);
const PROTECTED_TYPEDOC_KEYS = new Set([
	'entryPoints',
	'out',
	'tsconfig',
	'plugin',
	'router',
	'emit',
	'watch',
	'treatWarningsAsErrors',
	'treatValidationWarningsAsErrors',
]);

export const DEFAULT_API_LINK_KINDS: ReflectionKindName[] = [
	'class',
	'interface',
	'typeAlias',
	'enum',
	'variable',
	'function',
	'method',
	'accessor',
	'property',
];
export const DEFAULT_DOCSTRING_KINDS: ReflectionKindName[] = [...DEFAULT_API_LINK_KINDS];
export const DEFAULT_EXAMPLE_KINDS: ReflectionKindName[] = ['function', 'method', 'accessor'];
export const DEFAULT_MEMBER_PAGE_KINDS: MemberPageKind[] = ['method', 'property', 'accessor'];
export const DEFAULT_TYPEDOC_OPTIONS: Record<string, unknown> = {
	sort: ['kind', 'instance-first', 'alphabetical-ignoring-documents'],
};

function isRecord(value: unknown): value is Record<string, unknown> {
	return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function unknownKeys(value: Record<string, unknown>, allowed: ReadonlySet<string>): string[] {
	return Object.keys(value).filter((key) => !allowed.has(key));
}

function assertNoUnknownKeys(value: Record<string, unknown>, allowed: ReadonlySet<string>, label: string): void {
	const keys = unknownKeys(value, allowed);
	if (keys.length > 0) {
		throw new Error(`${label} contains unknown key${keys.length === 1 ? '' : 's'}: ${keys.join(', ')}`);
	}
}

function assertString(value: unknown, label: string): asserts value is string {
	if (typeof value !== 'string' || value.length === 0) {
		throw new Error(`${label} must be a non-empty string.`);
	}
}

function assertStringArray(
	value: unknown,
	label: string,
	{ allowEmpty = false, allowedValues }: { allowEmpty?: boolean; allowedValues?: ReadonlySet<string> } = {}
): asserts value is string[] {
	if (!Array.isArray(value) || (!allowEmpty && value.length === 0)) {
		throw new Error(`${label} must be ${allowEmpty ? 'an' : 'a non-empty'} array.`);
	}

	for (const item of value) {
		assertString(item, `${label} entries`);
		if (allowedValues && !allowedValues.has(item)) {
			throw new Error(`${label} contains unsupported value "${item}".`);
		}
	}

	if (new Set(value).size !== value.length) {
		throw new Error(`${label} must not contain duplicate values.`);
	}
}

function validateLinkEntryPoints(value: unknown): void {
	if (!Array.isArray(value) || value.length === 0) {
		throw new Error('linkEntryPoints must be a non-empty array.');
	}

	for (const [index, entryPoint] of value.entries()) {
		if (!isRecord(entryPoint)) {
			throw new Error(`linkEntryPoints[${index}] must be an object.`);
		}
		assertNoUnknownKeys(entryPoint, LINK_ENTRY_POINT_KEYS, `linkEntryPoints[${index}]`);
		assertString(entryPoint.path, `linkEntryPoints[${index}].path`);
		if (entryPoint.tsconfig !== undefined) {
			assertString(entryPoint.tsconfig, `linkEntryPoints[${index}].tsconfig`);
		}
		if (entryPoint.namespaceExportsOnly !== undefined && typeof entryPoint.namespaceExportsOnly !== 'boolean') {
			throw new Error(`linkEntryPoints[${index}].namespaceExportsOnly must be a boolean.`);
		}
	}
}

function validateChecks(value: unknown): void {
	if (!isRecord(value)) {
		throw new Error('checks must be an object.');
	}
	assertNoUnknownKeys(value, CHECK_KEYS, 'checks');
	for (const key of CHECK_KEYS) {
		if (value[key] !== undefined) {
			assertStringArray(value[key], `checks.${key}`, {
				allowEmpty: true,
				allowedValues: REFLECTION_KINDS,
			});
		}
	}
}

function validateExamples(value: unknown): void {
	if (value === false) {
		return;
	}
	if (!isRecord(value)) {
		throw new Error('examples must be false or an object.');
	}
	assertNoUnknownKeys(value, EXAMPLE_KEYS, 'examples');
	for (const key of EXAMPLE_KEYS) {
		if (value[key] !== undefined && typeof value[key] !== 'boolean') {
			throw new Error(`examples.${key} must be a boolean.`);
		}
	}
}

function validateTypeDocOverrides(value: unknown): void {
	if (!isRecord(value)) {
		throw new Error('typedoc must be an object.');
	}

	for (const key of Object.keys(value)) {
		if (PROTECTED_TYPEDOC_KEYS.has(key) || key.toLowerCase().startsWith('textmode')) {
			throw new Error(`typedoc.${key} is owned by @textmode/docs and cannot be overridden.`);
		}
	}
}

export function validateDocsConfig(config: unknown): asserts config is TextmodeDocsConfig {
	if (!isRecord(config)) {
		throw new Error('The documentation config must export an object created by defineDocs().');
	}
	assertNoUnknownKeys(config, TOP_LEVEL_KEYS, 'Documentation config');

	if (config.entryPoints !== undefined) {
		assertStringArray(config.entryPoints, 'entryPoints');
	}
	if (config.linkEntryPoints !== undefined) {
		validateLinkEntryPoints(config.linkEntryPoints);
	}
	if (config.sourceRoots !== undefined) {
		assertStringArray(config.sourceRoots, 'sourceRoots');
	}
	if (config.outputDir !== undefined) {
		assertString(config.outputDir, 'outputDir');
	}
	if (config.apiBaseUrl !== undefined) {
		assertString(config.apiBaseUrl, 'apiBaseUrl');
		try {
			new URL(config.apiBaseUrl);
		} catch {
			throw new Error('apiBaseUrl must be an absolute URL.');
		}
	}
	if (config.tsconfig !== undefined) {
		assertString(config.tsconfig, 'tsconfig');
	}
	if (config.memberPageKinds !== undefined) {
		assertStringArray(config.memberPageKinds, 'memberPageKinds', {
			allowEmpty: true,
			allowedValues: MEMBER_PAGE_KINDS,
		});
	}
	if (
		config.stripApiSelfLinks !== undefined &&
		config.stripApiSelfLinks !== 'minimal' &&
		config.stripApiSelfLinks !== 'full'
	) {
		throw new Error('stripApiSelfLinks must be "minimal" or "full".');
	}
	if (config.editLink !== undefined && typeof config.editLink !== 'boolean') {
		throw new Error('editLink must be a boolean.');
	}
	if (config.checks !== undefined) {
		validateChecks(config.checks);
	}
	if (config.examples !== undefined) {
		validateExamples(config.examples);
	}
	if (config.typedoc !== undefined) {
		validateTypeDocOverrides(config.typedoc);
	}
}

function sourceRootsForEntryPoints(entryPoints: readonly LinkEntryPoint[]): string[] {
	return Array.from(
		new Set(
			entryPoints.map((entryPoint) => {
				const normalized = entryPoint.path.replaceAll('\\', '/').replace(/^\.\//, '');
				const firstSegment = normalized.split('/')[0];
				return firstSegment || path.dirname(normalized);
			})
		)
	);
}

function resolveProjectPath(projectRoot: string, value: string): string {
	return path.resolve(projectRoot, value);
}

function origin(config: TextmodeDocsConfig, key: keyof TextmodeDocsConfig, fallback: string): string {
	return Object.hasOwn(config, key) ? 'textmode.docs.config.mjs' : fallback;
}

async function loadProjectConfig(
	projectRoot: string,
	requestedConfigPath?: string
): Promise<{ config: TextmodeDocsConfig; configPath: string | null }> {
	const configPath = requestedConfigPath
		? resolveProjectPath(projectRoot, requestedConfigPath)
		: path.join(projectRoot, 'textmode.docs.config.mjs');

	if (!fs.existsSync(configPath)) {
		if (requestedConfigPath) {
			throw new Error(`Documentation config does not exist: ${configPath}`);
		}
		return { config: {}, configPath: null };
	}

	const loaded = (await import(pathToFileURL(configPath).href)) as { default?: Record<PropertyKey, unknown> };
	const config = loaded.default;
	if (!config?.[CONFIG_MARKER]) {
		throw new Error(`${configPath} must default-export defineDocs({ ... }).`);
	}
	validateDocsConfig(config);
	return { config, configPath };
}

export async function resolveDocsConfig({
	cwd = process.cwd(),
	configPath: requestedConfigPath,
	out,
}: {
	cwd?: string;
	configPath?: string;
	out?: string;
} = {}): Promise<ResolvedDocsConfig> {
	const projectRoot = path.resolve(cwd);
	const packageJsonPath = path.join(projectRoot, 'package.json');
	if (!fs.existsSync(packageJsonPath)) {
		throw new Error(`Missing package.json in documentation project root: ${projectRoot}`);
	}

	const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8')) as Record<string, unknown>;
	assertString(packageJson.name, 'package.json#name');
	const packageDescription =
		typeof packageJson.description === 'string' && packageJson.description.trim()
			? packageJson.description.trim()
			: `API reference for ${packageJson.name}`;
	const { config, configPath } = await loadProjectConfig(projectRoot, requestedConfigPath);

	const entryPoints = config.entryPoints ?? ['src/index.ts'];
	const tsconfig = config.tsconfig ?? 'tsconfig.json';
	const linkEntryPoints: LinkEntryPoint[] =
		config.linkEntryPoints ??
		entryPoints.map((entryPoint) => ({
			path: entryPoint,
			tsconfig,
			namespaceExportsOnly: false,
		}));
	const sourceRoots = config.sourceRoots ?? sourceRootsForEntryPoints(linkEntryPoints);
	const checks = {
		apiLinks: config.checks?.apiLinks ?? DEFAULT_API_LINK_KINDS,
		docstrings: config.checks?.docstrings ?? DEFAULT_DOCSTRING_KINDS,
		examples: config.checks?.examples ?? DEFAULT_EXAMPLE_KINDS,
	};
	const examples =
		config.examples === false
			? false
			: {
					forbidGallerySourceBase: config.examples?.forbidGallerySourceBase ?? true,
				};
	const outputDir = out ?? config.outputDir ?? `api/${packageJson.name}`;

	return {
		projectRoot,
		configPath,
		packageJsonPath,
		packageName: packageJson.name,
		packageDescription,
		entryPoints: entryPoints.map((entryPoint) => resolveProjectPath(projectRoot, entryPoint)),
		linkEntryPoints: linkEntryPoints.map((entryPoint) => ({
			path: resolveProjectPath(projectRoot, entryPoint.path),
			tsconfig: resolveProjectPath(projectRoot, entryPoint.tsconfig ?? tsconfig),
			namespaceExportsOnly: entryPoint.namespaceExportsOnly ?? false,
		})),
		sourceRoots: sourceRoots.map((sourceRoot) => resolveProjectPath(projectRoot, sourceRoot)),
		outputDir: resolveProjectPath(projectRoot, outputDir),
		apiBaseUrl: config.apiBaseUrl ?? `https://code.textmode.art/api/${packageJson.name}`,
		tsconfig: resolveProjectPath(projectRoot, tsconfig),
		memberPageKinds: config.memberPageKinds ?? DEFAULT_MEMBER_PAGE_KINDS,
		stripApiSelfLinks: config.stripApiSelfLinks ?? 'full',
		editLink: config.editLink ?? false,
		checks,
		examples,
		typedoc: { ...DEFAULT_TYPEDOC_OPTIONS, ...(config.typedoc ?? {}) },
		origins: {
			packageName: 'package.json#name',
			packageDescription:
				typeof packageJson.description === 'string' && packageJson.description.trim()
					? 'package.json#description'
					: 'default',
			entryPoints: origin(config, 'entryPoints', 'default'),
			linkEntryPoints: origin(config, 'linkEntryPoints', origin(config, 'entryPoints', 'default')),
			sourceRoots: origin(config, 'sourceRoots', 'derived:linkEntryPoints'),
			outputDir: out ? 'command:--out' : origin(config, 'outputDir', 'derived:package.json#name'),
			apiBaseUrl: origin(config, 'apiBaseUrl', 'derived:package.json#name'),
			tsconfig: origin(config, 'tsconfig', 'default'),
			memberPageKinds: origin(config, 'memberPageKinds', 'default'),
			stripApiSelfLinks: origin(config, 'stripApiSelfLinks', 'default'),
			editLink: origin(config, 'editLink', 'default'),
			checks: {
				apiLinks: config.checks?.apiLinks ? 'textmode.docs.config.mjs' : 'default',
				docstrings: config.checks?.docstrings ? 'textmode.docs.config.mjs' : 'default',
				examples: config.checks?.examples ? 'textmode.docs.config.mjs' : 'default',
			},
			examples:
				config.examples === false
					? 'textmode.docs.config.mjs'
					: {
							forbidGallerySourceBase:
								config.examples?.forbidGallerySourceBase !== undefined
									? 'textmode.docs.config.mjs'
									: 'default',
						},
			typedoc: origin(config, 'typedoc', 'default'),
		},
	};
}

function displayPath(projectRoot: string, value: string): string {
	const relative = path.relative(projectRoot, value);
	return relative && !relative.startsWith('..') ? relative.split(path.sep).join('/') : value;
}

export function formatResolvedConfig(config: ResolvedDocsConfig): Record<string, unknown> {
	return {
		projectRoot: config.projectRoot,
		configPath: config.configPath,
		packageName: config.packageName,
		packageDescription: config.packageDescription,
		entryPoints: config.entryPoints.map((value) => displayPath(config.projectRoot, value)),
		linkEntryPoints: config.linkEntryPoints.map((entryPoint) => ({
			path: displayPath(config.projectRoot, entryPoint.path),
			tsconfig: displayPath(config.projectRoot, entryPoint.tsconfig),
			namespaceExportsOnly: entryPoint.namespaceExportsOnly,
		})),
		sourceRoots: config.sourceRoots.map((value) => displayPath(config.projectRoot, value)),
		outputDir: displayPath(config.projectRoot, config.outputDir),
		apiBaseUrl: config.apiBaseUrl,
		tsconfig: displayPath(config.projectRoot, config.tsconfig),
		memberPageKinds: config.memberPageKinds,
		stripApiSelfLinks: config.stripApiSelfLinks,
		editLink: config.editLink,
		checks: config.checks,
		examples: config.examples,
		typedoc: config.typedoc,
		origins: config.origins,
	};
}
