import fs from 'node:fs';
import path from 'node:path';

const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.mts', '.cts']);
const DISCOVERED_DIRECTORIES = ['src', 'test', 'tests', 'typedoc-entrypoints', 'vite-plugins'];
const ROOT_CONFIG_PATTERN = /^(?:vite|vitest)\.config\.(?:ts|mts|cts)$/;

/**
 * Error thrown for invalid project layout, missing files, or invalid TypeScript configuration.
 */
export class ProjectError extends Error {
	constructor(message: string, options?: ErrorOptions) {
		super(message, options);
		this.name = 'ProjectError';
	}
}

/**
 * Package manifest fields read by `@textmode/tsconfig`.
 */
export interface PackageManifest {
	/** Package name from `package.json`. */
	name: string;
	/** Package exports map used for declaration consumer verification. */
	exports?: Record<string, unknown>;
	/** Optional `@textmode/tsconfig` declaration emission settings. */
	textmodeTypes?: {
		/** Strip `@internal`-annotated symbols from emitted declarations. */
		stripInternal?: boolean;
	};
}

/**
 * Resolved TypeScript project metadata.
 */
export interface ResolvedTypeScriptProject {
	/** Absolute path to the package root directory. */
	root: string;
	/** Parsed `package.json` manifest. */
	manifest: PackageManifest;
	/** Absolute path to `package.json`. */
	manifestPath: string;
	/** Absolute path to the authoring `tsconfig.json`. */
	configPath: string;
	/** Absolute path to the `src/` directory. */
	sourceDir: string;
	/** Absolute path to the emitted declaration directory (`dist/types`). */
	declarationDir: string;
	/** Normalized declaration emission options. */
	declarationOptions: {
		/** Whether `@internal` symbols are stripped from declarations. */
		stripInternal: boolean;
	};
}

/**
 * Options accepted by {@link resolveProject}.
 */
export interface ResolveProjectOptions {
	/** Directory containing `package.json`. Defaults to `process.cwd()`. */
	cwd?: string;
	/** TypeScript config path relative to `cwd`. Defaults to `tsconfig.json`. */
	project?: string;
}

function readJson(filePath: string, label: string): unknown {
	try {
		return JSON.parse(fs.readFileSync(filePath, 'utf8'));
	} catch (error) {
		throw new ProjectError(`Could not read ${label} at ${filePath}.`, { cause: error });
	}
}

export function requireProjectPath(filePath: string, label: string): void {
	if (!fs.existsSync(filePath)) {
		throw new ProjectError(`Missing ${label}: ${filePath}`);
	}
}

/**
 * Resolve and validate the package manifest, `tsconfig.json`, and source layout for a project.
 *
 * @param options - Working directory and config path overrides.
 * @returns Validated project descriptors used by check, build, and verify tasks.
 * @throws {ProjectError} When required files or manifest fields are invalid.
 */
export function resolveProject(options: ResolveProjectOptions = {}): ResolvedTypeScriptProject {
	const { cwd = process.cwd(), project = 'tsconfig.json' } = options;
	const root = path.resolve(cwd);
	const manifestPath = path.join(root, 'package.json');
	const configPath = path.resolve(root, project);
	requireProjectPath(manifestPath, 'package.json');
	requireProjectPath(configPath, 'TypeScript config');
	const manifest = readJson(manifestPath, 'package.json') as Record<string, unknown>;
	if (typeof manifest.name !== 'string' || manifest.name.length === 0) {
		throw new ProjectError(`package.json#name must be a non-empty string in ${manifestPath}.`);
	}
	const textmodeTypes = (manifest.textmodeTypes ?? {}) as Record<string, unknown>;
	if (typeof textmodeTypes !== 'object' || textmodeTypes === null || Array.isArray(textmodeTypes)) {
		throw new ProjectError(`package.json#textmodeTypes must be an object in ${manifestPath}.`);
	}
	if (textmodeTypes.stripInternal !== undefined && typeof textmodeTypes.stripInternal !== 'boolean') {
		throw new ProjectError(`package.json#textmodeTypes.stripInternal must be a boolean in ${manifestPath}.`);
	}
	const sourceDir = path.join(root, 'src');
	requireProjectPath(sourceDir, 'source directory');
	return {
		root,
		manifest: manifest as unknown as PackageManifest,
		manifestPath,
		configPath,
		sourceDir,
		declarationDir: path.join(root, 'dist', 'types'),
		declarationOptions: {
			stripInternal: (textmodeTypes.stripInternal as boolean | undefined) ?? false,
		},
	};
}

function visitTypeScriptFiles(directory: string, output: Set<string>): void {
	if (!fs.existsSync(directory)) return;
	for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
		if (entry.isSymbolicLink()) continue;
		const filePath = path.join(directory, entry.name);
		if (entry.isDirectory()) {
			visitTypeScriptFiles(filePath, output);
		} else if (SOURCE_EXTENSIONS.has(path.extname(entry.name))) {
			output.add(path.resolve(filePath));
		}
	}
}

/**
 * Discover authored TypeScript source and config files under standard project directories.
 *
 * @param project - Resolved project metadata.
 * @returns Set of absolute file paths.
 */
export function discoverAuthoredFiles(project: ResolvedTypeScriptProject): Set<string> {
	const files = new Set<string>();
	for (const directory of DISCOVERED_DIRECTORIES) {
		visitTypeScriptFiles(path.join(project.root, directory), files);
	}
	for (const entry of fs.readdirSync(project.root, { withFileTypes: true })) {
		if (entry.isFile() && ROOT_CONFIG_PATTERN.test(entry.name)) {
			files.add(path.join(project.root, entry.name));
		}
	}
	return files;
}
