import fs from 'node:fs';
import path from 'node:path';

import { checkSketchTitle } from './sketch-title.js';

const INCLUDE_CODE_PATTERN = /\{@includeCode\s+([^}\s]+)[^}]*\}/g;
const MANIFEST_KEYS = new Set(['version', 'description', 'groups']);
const GROUP_KEYS = new Set(['name', 'description', 'examples', 'subgroups']);
const SUBGROUP_KEYS = new Set(['name', 'description', 'examples']);
const EXAMPLE_KEYS = new Set(['title', 'description', 'sourceFile', 'status']);

export const EXAMPLES_DIR = 'examples';
export const EXAMPLES_INDEX = path.join(EXAMPLES_DIR, 'index.html');
export const EXAMPLES_MANIFEST = path.join(EXAMPLES_DIR, 'manifest.json');
export const SOURCE_DIR = 'src';

/**
 * Flattened example entry extracted from an examples manifest.
 */
export interface ManifestExampleEntry {
	title?: unknown;
	description?: unknown;
	sourceFile?: unknown;
	status?: unknown;
	groupName?: unknown;
	groupDescription?: unknown;
	subgroupName?: unknown;
}

/**
 * Options accepted by {@link validateExamplesManifest}.
 */
export interface ValidateExamplesManifestOptions {
	/** Absolute path to the package root containing the examples directory. */
	projectRoot: string;
	/** Relative examples directory name. Defaults to `'examples'`. */
	examplesDir?: string;
	/** Relative path to the examples manifest JSON file. Defaults to `'examples/manifest.json'`. */
	examplesManifest?: string;
	/** Source directory scanned for `{@includeCode ...}` references. Defaults to `<projectRoot>/src`. */
	sourceDir?: string;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
	return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function getUnknownKeys(value: Record<string, unknown>, allowedKeys: ReadonlySet<string>): string[] {
	return Object.keys(value).filter((key) => !allowedKeys.has(key));
}

export function toRepositoryPath(filePath: string, projectRoot: string): string {
	return path.relative(projectRoot, filePath).split(path.sep).join('/');
}

export function getTypeScriptFiles(directory: string): string[] {
	const files: string[] = [];

	for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
		const entryPath = path.join(directory, entry.name);

		if (entry.isDirectory()) {
			files.push(...getTypeScriptFiles(entryPath));
		} else if (entry.isFile() && entry.name.endsWith('.ts')) {
			files.push(entryPath);
		}
	}

	return files;
}

export function readExamplesManifest(manifestPath: string = EXAMPLES_MANIFEST): unknown {
	return JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as unknown;
}

export function readExamplesIndex(indexPath: string = EXAMPLES_INDEX): string {
	return fs.readFileSync(indexPath, 'utf8');
}

export function getManifestExamples(manifest: { groups: unknown[] }): ManifestExampleEntry[] {
	return manifest.groups.flatMap((group) => {
		if (!isRecord(group)) {
			return [];
		}

		if (Array.isArray(group.subgroups)) {
			return group.subgroups.flatMap((sg) =>
				isRecord(sg) && Array.isArray(sg.examples)
					? sg.examples.filter(isRecord).map((example) => ({
							...example,
							groupName: group.name,
							groupDescription: group.description,
							subgroupName: sg.name,
						}))
					: []
			);
		}

		return Array.isArray(group.examples)
			? group.examples.filter(isRecord).map((example) => ({
					...example,
					groupName: group.name,
					groupDescription: group.description,
				}))
			: [];
	});
}

export function getTypeDocExampleIncludes(
	sourceDir: string,
	examplesDir: string = EXAMPLES_DIR,
	projectRoot: string = path.dirname(sourceDir)
): Array<{ file: string; includeTarget: string; sourceFile: string }> {
	const includes: Array<{ file: string; includeTarget: string; sourceFile: string }> = [];

	for (const file of getTypeScriptFiles(sourceDir)) {
		const content = fs.readFileSync(file, 'utf8');
		let match: RegExpExecArray | null;

		INCLUDE_CODE_PATTERN.lastIndex = 0;
		while ((match = INCLUDE_CODE_PATTERN.exec(content)) !== null) {
			const includeTarget = match[1];
			const resolvedPath = path.resolve(path.dirname(file), includeTarget);
			const sourceFile = toRepositoryPath(resolvedPath, projectRoot);

			if (sourceFile.startsWith(`${examplesDir}/`)) {
				includes.push({
					file: toRepositoryPath(file, projectRoot),
					includeTarget,
					sourceFile,
				});
			}
		}
	}

	return includes;
}

export function validateExamplesGallery(
	indexContent: string,
	{
		examplesIndex = EXAMPLES_INDEX,
		examplesManifest = EXAMPLES_MANIFEST,
		forbidGallerySourceBase = true,
	}: { examplesIndex?: string; examplesManifest?: string; forbidGallerySourceBase?: boolean } = {}
): string[] {
	const issues: string[] = [];

	if (/const\s+GROUPS\s*=/.test(indexContent)) {
		issues.push(`${examplesIndex} must not declare \`const GROUPS\`; ${examplesManifest} is authoritative.`);
	}

	if (!indexContent.includes('manifest.json')) {
		issues.push(`${examplesIndex} must load ${examplesManifest}.`);
	}

	if (forbidGallerySourceBase && /data-source-base\s*=/.test(indexContent)) {
		issues.push(
			`${examplesIndex} must not hardcode a source base; preview links should resolve from example paths.`
		);
	}

	return issues;
}

/**
 * Validate an examples manifest object against repository files, sketch headers, and TypeDoc `@includeCode` targets.
 *
 * @param manifest - Parsed JSON contents of `examples/manifest.json`.
 * @param options - Project paths used to resolve sketches and TypeScript source files.
 * @returns List of human-readable validation error messages (empty when valid).
 */
export function validateExamplesManifest(manifest: unknown, options: ValidateExamplesManifestOptions): string[] {
	if (typeof options?.projectRoot !== 'string' || options.projectRoot.length === 0) {
		throw new Error('validateExamplesManifest requires projectRoot.');
	}
	const projectRoot = options.projectRoot;
	const examplesDir = options.examplesDir ?? EXAMPLES_DIR;
	const examplesManifest = options.examplesManifest ?? EXAMPLES_MANIFEST;
	const sourceDir = options.sourceDir ?? path.resolve(projectRoot, SOURCE_DIR);
	const issues: string[] = [];

	if (!isRecord(manifest)) {
		return ['Manifest root must be an object.'];
	}

	for (const key of getUnknownKeys(manifest, MANIFEST_KEYS)) {
		issues.push(`Manifest contains unknown top-level key: ${key}`);
	}

	if (manifest.version !== 1) {
		issues.push('Manifest `version` must be `1`.');
	}

	if (typeof manifest.description !== 'string' || manifest.description.length === 0) {
		issues.push('Manifest `description` must be a non-empty string.');
	}

	if (!Array.isArray(manifest.groups)) {
		return ['Manifest `groups` must be an array.'];
	}

	for (const [groupIndex, group] of manifest.groups.entries()) {
		if (!isRecord(group)) {
			issues.push(`Manifest group ${groupIndex + 1} must be an object.`);
			continue;
		}

		for (const key of getUnknownKeys(group, GROUP_KEYS)) {
			issues.push(`Manifest group "${String(group.name ?? groupIndex + 1)}" contains unknown key: ${key}`);
		}

		if (typeof group.name !== 'string' || group.name.length === 0) {
			issues.push(`Manifest group ${groupIndex + 1} is missing a name.`);
		}

		if (typeof group.description !== 'string' || group.description.length === 0) {
			issues.push(`Manifest group "${String(group.name ?? groupIndex + 1)}" is missing a description.`);
		}

		const hasExamples = Array.isArray(group.examples);
		const hasSubgroups = Array.isArray(group.subgroups);

		if (hasExamples && hasSubgroups) {
			issues.push(
				`Manifest group "${String(group.name)}" must not have both \`examples\` and \`subgroups\`. Use one or the other.`
			);
			continue;
		}

		if (!hasExamples && !hasSubgroups) {
			issues.push(
				`Manifest group "${String(group.name)}" must have either an \`examples\` array or a \`subgroups\` array.`
			);
			continue;
		}

		if (hasSubgroups) {
			for (const [sgIndex, sg] of (group.subgroups as unknown[]).entries()) {
				if (!isRecord(sg)) {
					issues.push(`Manifest subgroup ${sgIndex + 1} in group "${String(group.name)}" must be an object.`);
					continue;
				}

				for (const key of getUnknownKeys(sg, SUBGROUP_KEYS)) {
					issues.push(
						`Manifest subgroup "${String(sg.name ?? sgIndex + 1)}" in group "${String(group.name)}" contains unknown key: ${key}`
					);
				}

				if (typeof sg.name !== 'string' || sg.name.length === 0) {
					issues.push(`Manifest subgroup ${sgIndex + 1} in group "${String(group.name)}" is missing a name.`);
				}

				if (!Array.isArray(sg.examples)) {
					issues.push(
						`Manifest subgroup "${String(sg.name ?? sgIndex + 1)}" in group "${String(group.name)}" examples must be an array.`
					);
					continue;
				}

				for (const [exampleIndex, example] of sg.examples.entries()) {
					if (!isRecord(example)) {
						issues.push(
							`Manifest example ${exampleIndex + 1} in subgroup "${String(sg.name)}" of group "${String(group.name)}" must be an object.`
						);
						continue;
					}

					for (const key of getUnknownKeys(example, EXAMPLE_KEYS)) {
						issues.push(
							`Manifest example "${String(example.sourceFile ?? `${String(group.name)}.${String(sg.name)}.${exampleIndex + 1}`)}" contains unknown key: ${key}`
						);
					}
				}
			}
		} else {
			for (const [exampleIndex, example] of (group.examples as unknown[]).entries()) {
				if (!isRecord(example)) {
					issues.push(
						`Manifest example ${exampleIndex + 1} in group "${String(group.name)}" must be an object.`
					);
					continue;
				}

				for (const key of getUnknownKeys(example, EXAMPLE_KEYS)) {
					issues.push(
						`Manifest example "${String(example.sourceFile ?? `${String(group.name)}.${exampleIndex + 1}`)}" contains unknown key: ${key}`
					);
				}
			}
		}
	}

	const manifestExamples = getManifestExamples({ groups: manifest.groups });
	const manifestFiles = manifestExamples.map((example) => example.sourceFile);

	if (manifestFiles.length === 0) {
		issues.push('Manifest must include at least one example.');
	}

	const seen = new Set<string>();
	for (const example of manifestExamples) {
		if (typeof example.sourceFile !== 'string') {
			issues.push('Manifest examples must include a string sourceFile.');
			continue;
		}

		if (seen.has(example.sourceFile)) {
			issues.push(`Manifest contains duplicate source file: ${example.sourceFile}`);
		}
		seen.add(example.sourceFile);

		if (typeof example.title !== 'string' || example.title.length === 0) {
			issues.push(`Manifest example "${example.sourceFile}" is missing a title.`);
		}

		if (
			example.status !== undefined &&
			example.status !== 'good' &&
			example.status !== 'bad' &&
			example.status !== 'unrated'
		) {
			issues.push(
				`Manifest example "${example.sourceFile}" status must be "good", "bad", or "unrated", but found "${String(example.status)}".`
			);
		}

		if (!example.sourceFile.startsWith(`${examplesDir}/`) || !example.sourceFile.endsWith('/sketch.js')) {
			issues.push(`Manifest example "${example.sourceFile}" sourceFile must be an examples/**/sketch.js path.`);
		}

		const sketchPath = path.resolve(projectRoot, example.sourceFile);
		if (!fs.existsSync(sketchPath)) {
			issues.push(`Manifest example is missing its sketch file: ${example.sourceFile}`);
			continue;
		}

		const titleCheck = checkSketchTitle(
			fs.readFileSync(sketchPath, 'utf8'),
			typeof example.title === 'string' ? example.title : undefined
		);

		if (titleCheck.kind === 'missing') {
			issues.push(`Manifest example "${example.sourceFile}" sketch is missing an @title tag.`);
		} else if (titleCheck.kind === 'mismatch') {
			issues.push(
				`Manifest example "${example.sourceFile}" title "${String(example.title)}" must match sketch @title "${titleCheck.actual}".`
			);
		}
	}

	const manifestFileSet = new Set(manifestFiles);
	for (const include of getTypeDocExampleIncludes(sourceDir, examplesDir, projectRoot)) {
		if (!manifestFileSet.has(include.sourceFile)) {
			issues.push(
				`TypeDoc includeCode in "${include.file}" references "${include.includeTarget}" (${include.sourceFile}), but that sketch is not in ${examplesManifest}.`
			);
		}
	}

	return issues;
}
