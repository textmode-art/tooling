import path from 'node:path';

import { STRIPPED_DECLARATION_DOC_TAGS } from './declaration-doc-tags.js';
import { discoverAuthoredFiles, type ResolvedTypeScriptProject } from './project.js';
import { readEffectiveConfig, runTypeScript, type EffectiveTypeScriptConfig } from './typescript-compiler.js';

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
