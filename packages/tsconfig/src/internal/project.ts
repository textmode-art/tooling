import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

import { STRIPPED_DECLARATION_DOC_TAGS, sanitizeDeclarationDocTags } from './declaration-doc-tags.js';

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

/**
 * Effective TypeScript configuration returned by `tsc --showConfig`.
 */
export interface EffectiveTypeScriptConfig {
	/** Resolved compiler options. */
	compilerOptions?: Record<string, unknown>;
	/** Resolved source files claimed by the project. */
	files?: string[];
}

/**
 * Structured project summary returned by {@link describeProject}.
 */
export interface ProjectDescription {
	/** Absolute path to the project root. */
	projectRoot: string;
	/** Package name from `package.json`. */
	packageName: string;
	/** Path to the TypeScript config relative to `projectRoot`. */
	config: string;
	/** Files claimed by the TypeScript project, relative to `projectRoot`. */
	files: string[];
	/** Authored TypeScript files not claimed by the project config. */
	unclaimedFiles: string[];
	/** Effective compiler options reported by `tsc --showConfig`. */
	compilerOptions: Record<string, unknown> | undefined;
	/** Declaration emission settings owned by `textmode-types build`. */
	declarations: {
		sourceDir: string;
		declarationDir: string;
		excludedTests: boolean;
		declarationMap: boolean;
		strippedDocTags: readonly string[];
		stripInternal: boolean;
		types: string[];
	};
}

function readJson(filePath: string, label: string): unknown {
	try {
		return JSON.parse(fs.readFileSync(filePath, 'utf8'));
	} catch (error) {
		throw new ProjectError(`Could not read ${label} at ${filePath}.`, { cause: error });
	}
}

function requireFile(filePath: string, label: string): void {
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
	requireFile(manifestPath, 'package.json');
	requireFile(configPath, 'TypeScript config');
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
	requireFile(sourceDir, 'source directory');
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

function resolveTypeScript(project: ResolvedTypeScriptProject): string {
	try {
		const require = createRequire(project.manifestPath);
		return require.resolve('typescript/bin/tsc');
	} catch (error) {
		throw new ProjectError(`Could not resolve TypeScript from ${project.root}.`, { cause: error });
	}
}

function runTypeScript(
	project: ResolvedTypeScriptProject,
	args: string[],
	{ capture = false }: { capture?: boolean } = {}
): SpawnSyncReturns<string> {
	const result = spawnSync(process.execPath, [resolveTypeScript(project), ...args], {
		cwd: project.root,
		encoding: 'utf8',
		stdio: capture ? 'pipe' : 'inherit',
	});
	if (result.error) {
		throw new ProjectError(`Could not start TypeScript: ${result.error.message}`, { cause: result.error });
	}
	return result;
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

/**
 * Run `tsc --showConfig` to obtain the effective TypeScript configuration for a project.
 *
 * @param project - Resolved project metadata.
 * @returns Parsed JSON output from `tsc --showConfig`.
 */
export function readEffectiveConfig(project: ResolvedTypeScriptProject): EffectiveTypeScriptConfig {
	const result = runTypeScript(project, ['--showConfig', '-p', project.configPath], { capture: true });
	if (result.status !== 0) {
		throw new ProjectError(
			result.stderr.trim() || result.stdout.trim() || 'TypeScript could not resolve the config.'
		);
	}
	try {
		return JSON.parse(result.stdout) as EffectiveTypeScriptConfig;
	} catch (error) {
		throw new ProjectError('TypeScript returned invalid JSON from --showConfig.', { cause: error });
	}
}

/**
 * Find authored TypeScript files that are not included in the effective `tsconfig.json`.
 *
 * @param project - Resolved project metadata.
 * @param effectiveConfig - Optional pre-computed effective TypeScript config.
 * @returns Sorted list of absolute paths for unclaimed files.
 */
export function findUnclaimedFiles(
	project: ResolvedTypeScriptProject,
	effectiveConfig: EffectiveTypeScriptConfig = readEffectiveConfig(project)
): string[] {
	const claimed = new Set((effectiveConfig.files ?? []).map((file) => path.resolve(project.root, file)));
	return [...discoverAuthoredFiles(project)].filter((file) => !claimed.has(file)).sort();
}

/**
 * Verify that all authored TypeScript files are claimed by the config and pass `tsc --noEmit`.
 *
 * @param project - Resolved project metadata.
 * @returns `true` when every file is claimed and type checking succeeds.
 */
export function checkProject(project: ResolvedTypeScriptProject): boolean {
	const effectiveConfig = readEffectiveConfig(project);
	const unclaimed = findUnclaimedFiles(project, effectiveConfig);
	if (unclaimed.length > 0) {
		console.error('TypeScript config does not claim every authored TypeScript file:');
		for (const file of unclaimed) {
			console.error(`- ${path.relative(project.root, file)}`);
		}
		return false;
	}
	const result = runTypeScript(project, ['--noEmit', '-p', project.configPath]);
	if (result.status === 0) {
		console.log(`TypeScript check passed (${(effectiveConfig.files ?? []).length} files).`);
		return true;
	}
	return false;
}

function withTemporaryConfig<T>(config: Record<string, unknown>, callback: (configPath: string) => T): T {
	const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-types-'));
	const configPath = path.join(temporaryDirectory, 'tsconfig.json');
	try {
		fs.writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`);
		return callback(configPath);
	} finally {
		fs.rmSync(temporaryDirectory, { recursive: true, force: true });
	}
}

function declarationConfig(project: ResolvedTypeScriptProject): Record<string, unknown> {
	return {
		extends: project.configPath,
		compilerOptions: {
			noEmit: false,
			declaration: true,
			declarationMap: false,
			emitDeclarationOnly: true,
			stripInternal: project.declarationOptions.stripInternal,
			rootDir: project.sourceDir,
			declarationDir: project.declarationDir,
			noEmitOnError: true,
			types: [],
		},
		include: [path.join(project.sourceDir, '**/*')],
		exclude: [
			path.join(project.sourceDir, '**/*.test.ts'),
			path.join(project.sourceDir, '**/*.test.tsx'),
			path.join(project.sourceDir, '**/*.spec.ts'),
			path.join(project.sourceDir, '**/*.spec.tsx'),
		],
	};
}

/**
 * Emit production `.d.ts` declarations to `dist/types` and strip TypeDoc category tags.
 *
 * @param project - Resolved project metadata.
 * @returns `true` when declarations emit and sanitize without error.
 */
export function buildDeclarations(project: ResolvedTypeScriptProject): boolean {
	const config = declarationConfig(project);
	fs.rmSync(project.declarationDir, { recursive: true, force: true });
	const result = withTemporaryConfig(config, (configPath) => runTypeScript(project, ['-p', configPath]));
	if (result.status === 0) {
		try {
			const sanitized = sanitizeDeclarationDocTags(project.declarationDir);
			if (sanitized.removedTags > 0) {
				console.log(`Stripped ${sanitized.removedTags} TypeDoc category tag(s) from declarations.`);
			}
		} catch (error) {
			console.error(
				`Could not sanitize TypeDoc category tags: ${error instanceof Error ? error.message : String(error)}`
			);
			return false;
		}
		console.log(`Declarations written to ${path.relative(project.root, project.declarationDir)}.`);
		return true;
	}
	return false;
}

function exportedSpecifiers(manifest: PackageManifest): string[] {
	if (!manifest.exports || typeof manifest.exports !== 'object') return [manifest.name];
	return Object.keys(manifest.exports)
		.filter((key) => (key === '.' || key.startsWith('./')) && !key.endsWith('.json'))
		.map((key) => (key === '.' ? manifest.name : `${manifest.name}/${key.slice(2)}`));
}

function linkPackage(project: ResolvedTypeScriptProject, consumerRoot: string): void {
	const packagePath = path.join(consumerRoot, 'node_modules', ...project.manifest.name.split('/'));
	fs.mkdirSync(path.dirname(packagePath), { recursive: true });
	fs.symlinkSync(project.root, packagePath, 'dir');
}

/**
 * Verify that every published package export resolves cleanly from an isolated consumer project.
 *
 * @param project - Resolved project metadata.
 * @returns `true` when declarations resolve under both bundler and NodeNext resolution modes.
 */
export function verifyDeclarations(project: ResolvedTypeScriptProject): boolean {
	requireFile(project.declarationDir, 'built declaration directory');
	const specifiers = exportedSpecifiers(project.manifest);
	const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-types-consumer-'));
	try {
		linkPackage(project, temporaryDirectory);
		const imports = specifiers.map((specifier) => `import '${specifier}';`).join('\n');
		fs.writeFileSync(path.join(temporaryDirectory, 'consumer.ts'), `${imports}\n`);
		const profiles: Array<{ name: string; module: string; moduleResolution: string }> = [
			{ name: 'bundler', module: 'ESNext', moduleResolution: 'bundler' },
			{ name: 'NodeNext', module: 'NodeNext', moduleResolution: 'NodeNext' },
		];
		for (const profile of profiles) {
			const configPath = path.join(temporaryDirectory, `tsconfig.${profile.name}.json`);
			fs.writeFileSync(
				configPath,
				`${JSON.stringify(
					{
						compilerOptions: {
							target: 'ES2022',
							module: profile.module,
							lib: ['ES2022', 'DOM', 'DOM.Iterable'],
							moduleResolution: profile.moduleResolution,
							preserveSymlinks: true,
							strict: true,
							noEmit: true,
							types: [],
							skipLibCheck: false,
						},
						files: ['consumer.ts'],
					},
					null,
					2
				)}\n`
			);
			const consumerProject: ResolvedTypeScriptProject = {
				...project,
				root: temporaryDirectory,
				manifestPath: project.manifestPath,
				configPath,
			};
			const result = runTypeScript(consumerProject, ['-p', configPath]);
			if (result.status !== 0) {
				console.error(`Declaration verification failed under moduleResolution=${profile.moduleResolution}.`);
				return false;
			}
		}
		console.log(`Published declarations resolve for ${specifiers.length} export(s).`);
		return true;
	} finally {
		fs.rmSync(temporaryDirectory, { recursive: true, force: true });
	}
}

/**
 * Build a JSON-serializable summary of the resolved authoring and declaration TypeScript programs.
 *
 * @param project - Resolved project metadata.
 * @returns Structured project summary.
 */
export function describeProject(project: ResolvedTypeScriptProject): ProjectDescription {
	const effectiveConfig = readEffectiveConfig(project);
	return {
		projectRoot: project.root,
		packageName: project.manifest.name,
		config: path.relative(project.root, project.configPath),
		files: (effectiveConfig.files ?? []).map((file) =>
			path.relative(project.root, path.resolve(project.root, file))
		),
		unclaimedFiles: findUnclaimedFiles(project, effectiveConfig).map((file) => path.relative(project.root, file)),
		compilerOptions: effectiveConfig.compilerOptions,
		declarations: {
			sourceDir: path.relative(project.root, project.sourceDir),
			declarationDir: path.relative(project.root, project.declarationDir),
			excludedTests: true,
			declarationMap: false,
			strippedDocTags: STRIPPED_DECLARATION_DOC_TAGS,
			stripInternal: project.declarationOptions.stripInternal,
			types: [],
		},
	};
}
