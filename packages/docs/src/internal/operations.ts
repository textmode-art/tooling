import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { ReflectionKind } from 'typedoc';

import { analyzeExampleSource } from '../example-quality.js';
import type { ResolvedDocsConfig } from './config.js';
import { collectApiDocIssues, countApiDocIssues, createApiLinkTargets } from './lib/api-doc-checks.js';
import { readMarkdownRoutes } from './lib/api-doc-routes.js';
import {
	getManifestExamples,
	readExamplesIndex,
	readExamplesManifest,
	validateExamplesGallery,
	validateExamplesManifest,
} from './lib/example-checks.js';
import { findJsdocBeforeLine, getLineStartOffsets, upsertSeeLine } from './lib/jsdoc-comments.js';
import { getIncludedReflections, shouldProcessEntryPointReflection, sourceIsInRoots } from './lib/reflection-policy.js';
import { renderIssueSection, renderList } from './lib/reporting.js';
import { reflectionKindsMask, withAccessorKind } from './reflection-kinds.js';
import { buildDocs, loadEntryPointProject, watchDocs } from './typedoc-runner.js';

async function withTemporaryDocs<T extends { ok: boolean }>(
	config: ResolvedDocsConfig,
	{ strict = false }: { strict?: boolean } = {},
	callback: (context: { outputDir: string }) => Promise<T>
): Promise<T | { ok: false; reason: 'typedoc' }> {
	const outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-docs-'));
	try {
		const result = await buildDocs(config, { outputDir, strict });
		if (!result.ok) {
			return { ok: false, reason: 'typedoc' };
		}
		return await callback({ outputDir });
	} finally {
		fs.rmSync(outputDir, { recursive: true, force: true });
	}
}

function checkKinds(config: ResolvedDocsConfig, includeAccessors: boolean) {
	const docstrings = includeAccessors ? withAccessorKind(config.checks.docstrings) : config.checks.docstrings;
	const examples = includeAccessors ? withAccessorKind(config.checks.examples) : config.checks.examples;
	return {
		apiLinks: reflectionKindsMask(config.checks.apiLinks),
		docstrings: reflectionKindsMask(docstrings),
		examples: reflectionKindsMask(examples),
	};
}

function exampleScopeLabel(targetKinds: ReflectionKind): string {
	return targetKinds & ReflectionKind.Accessor
		? 'exported functions, methods, and accessors'
		: 'exported functions and methods';
}

async function loadCheckProjects(config: ResolvedDocsConfig) {
	const entryPoints = config.linkEntryPoints.length
		? config.linkEntryPoints
		: [{ path: config.entryPoints[0], tsconfig: config.tsconfig }];
	return Promise.all(
		entryPoints.map((entryPoint) =>
			loadEntryPointProject({
				entryPoint: entryPoint.path,
				tsconfig: entryPoint.tsconfig,
				packageName: config.packageName,
				projectRoot: config.projectRoot,
			})
		)
	);
}

export async function apiCheck(
	config: ResolvedDocsConfig,
	routes: ReadonlySet<string>,
	{ includeAccessors = false }: { includeAccessors?: boolean } = {}
): Promise<boolean> {
	const projects = await loadCheckProjects(config);
	const kinds = checkKinds(config, includeAccessors);
	const apiLinkReflections = projects.flatMap((project) => getIncludedReflections(project, kinds.apiLinks));
	const docstringReflections = projects.flatMap((project) => getIncludedReflections(project, kinds.docstrings));
	const exampleReflections = projects.flatMap((project) => getIncludedReflections(project, kinds.examples));
	const issues = collectApiDocIssues({
		apiBaseUrl: config.apiBaseUrl,
		apiLinkReflections,
		docstringReflections,
		exampleReflections,
		routes,
	});
	const issueCount = countApiDocIssues(issues);
	const entryPoints = config.linkEntryPoints.map((entryPoint) => path.relative(config.projectRoot, entryPoint.path));
	const entryPointLabel = entryPoints.join(', ');
	const scopeLabel = exampleScopeLabel(kinds.examples);

	if (issueCount === 0) {
		console.log('Public API documentation check passed.');
		console.log(
			`Scanned ${docstringReflections.length} documented public API reflections from ${entryPointLabel}.`
		);
		console.log('Policy: skip private/protected/inherited members and any API path segment starting with "_".');
		console.log('Every included API item has a JSDoc docstring and a valid code.textmode.art API link.');
		console.log(`Every included ${scopeLabel} has at least one @example tag.`);
		if (!includeAccessors && !config.checks.examples.includes('accessor')) {
			console.log('Accessors are excluded by default. Re-run with --include-accessors to check them too.');
		}
		return true;
	}

	console.error('Public API documentation check failed.');
	console.error(`Scanned ${docstringReflections.length} documented public API reflections from ${entryPointLabel}.`);
	console.error('Policy: skip private/protected/inherited members and any API path segment starting with "_".');
	console.error(
		`Found ${issueCount} issue(s): ${issues.missingDocstrings.length} missing docstring, ${issues.missingExamples.length} missing @example, ${issues.missingApiLinks.length} missing API link, ${issues.invalidApiLinks.length} invalid API link.`
	);
	if (!includeAccessors && !config.checks.examples.includes('accessor')) {
		console.error('Accessors are excluded by default. Re-run with --include-accessors to check them too.');
	}
	renderIssueSection('Missing JSDoc docstring', issues.missingDocstrings, console.error);
	renderIssueSection('Missing @example tag', issues.missingExamples, console.error);
	renderIssueSection('Missing code.textmode.art API link', issues.missingApiLinks, console.error);
	renderIssueSection('Invalid code.textmode.art API link', issues.invalidApiLinks, console.error);
	return false;
}

export function examplesCheck(config: ResolvedDocsConfig): boolean {
	if (config.examples === false) {
		console.log('Example checks are disabled for this package.');
		return true;
	}

	console.log(`Checking ${config.packageName} example sketches...`);
	const examplesIndex = path.join(config.projectRoot, 'examples/index.html');
	const examplesManifest = path.join(config.projectRoot, 'examples/manifest.json');
	const sourceDir = path.join(config.projectRoot, 'src');
	const indexContent = readExamplesIndex(examplesIndex);
	const manifest = readExamplesManifest(examplesManifest);
	const galleryIssues = validateExamplesGallery(indexContent, {
		examplesIndex: 'examples/index.html',
		examplesManifest: 'examples/manifest.json',
		forbidGallerySourceBase: config.examples.forbidGallerySourceBase,
	});
	const manifestIssues = validateExamplesManifest(manifest, {
		projectRoot: config.projectRoot,
		examplesDir: 'examples',
		examplesManifest: 'examples/manifest.json',
		sourceDir,
	});
	const validationIssues = [...galleryIssues, ...manifestIssues];
	if (validationIssues.length > 0) {
		renderList('Examples validation failed:', validationIssues);
		return false;
	}

	const examples = getManifestExamples(manifest as { groups: unknown[] });
	console.log(`Found ${examples.length} manifest examples from examples/manifest.json.`);

	let passedCount = 0;
	let failedCount = 0;
	const failures: Array<{ file: string; issues: string[] }> = [];
	const reviews: Array<{ file: string; items: string[] }> = [];
	for (const entry of examples) {
		const file = String(entry.sourceFile);
		const title = typeof entry.title === 'string' ? entry.title : undefined;
		const sketchPath = path.join(config.projectRoot, file);
		const { issues, review } = analyzeExampleSource(fs.readFileSync(sketchPath, 'utf8'), {
			title,
			fileName: sketchPath,
		});
		const actionable = review.filter((item) => !item.startsWith('Inspect label layer identity'));
		if (actionable.length) reviews.push({ file, items: actionable });
		if (issues.length === 0) {
			passedCount += 1;
		} else {
			failedCount += 1;
			failures.push({ file, issues });
		}
	}

	console.log(`\nResults: ${passedCount} passed, ${failedCount} failed.\n`);
	for (const { file, items } of reviews) {
		for (const item of items) console.log(`Review ${file}: ${item}`);
	}
	if (failures.length === 0) {
		console.log('All checked sketches passed automated checks; visual and educational review remains necessary.');
		return true;
	}

	console.error('Validation failed for the following sketches:');
	for (const failure of failures) {
		console.error(`\n- ${failure.file}:`);
		for (const issue of failure.issues) {
			console.error(`  * ${issue}`);
		}
	}
	return false;
}

async function collectPendingEdits(
	config: ResolvedDocsConfig,
	routes: ReadonlySet<string>
): Promise<Map<string, Array<{ line: number; seeLine: string }>>> {
	const pendingByFile = new Map<string, Array<{ line: number; seeLine: string }>>();
	const targetKinds = reflectionKindsMask(config.checks.apiLinks);

	for (const entryPoint of config.linkEntryPoints) {
		const project = await loadEntryPointProject({
			entryPoint: entryPoint.path,
			tsconfig: entryPoint.tsconfig,
			packageName: config.packageName,
			projectRoot: config.projectRoot,
		});
		const reflections = getIncludedReflections(project, targetKinds);

		for (const reflection of reflections) {
			if (!shouldProcessEntryPointReflection(entryPoint, reflection)) {
				continue;
			}
			for (const target of createApiLinkTargets(reflection, routes, config.apiBaseUrl)) {
				if (!target.source?.line || !sourceIsInRoots(target.source, config.sourceRoots)) {
					continue;
				}
				const entries = pendingByFile.get(target.source.fullFileName) ?? [];
				entries.push({ line: target.source.line, seeLine: target.seeLine });
				pendingByFile.set(target.source.fullFileName, entries);
			}
		}
	}
	return pendingByFile;
}

function applyPendingEdits(
	config: ResolvedDocsConfig,
	pendingByFile: ReadonlyMap<string, Array<{ line: number; seeLine: string }>>
): { changedFiles: number; insertedLinks: number } {
	let changedFiles = 0;
	let insertedLinks = 0;

	for (const [fileName, entries] of pendingByFile) {
		const originalText = fs.readFileSync(fileName, 'utf8');
		let text = originalText;
		const uniqueEntries = Array.from(
			new Map(entries.map((entry) => [`${entry.line}\0${entry.seeLine}`, entry])).values()
		);
		for (const entry of uniqueEntries.sort((left, right) => right.line - left.line)) {
			const before = text;
			const lineStarts = getLineStartOffsets(text);
			const comment = findJsdocBeforeLine(text, lineStarts, entry.line);
			if (!comment) {
				continue;
			}
			text = upsertSeeLine(text, comment, entry.seeLine, config.apiBaseUrl);
			if (text !== before) {
				insertedLinks += 1;
			}
		}
		if (text !== originalText) {
			fs.writeFileSync(fileName, text);
			changedFiles += 1;
		}
	}
	return { changedFiles, insertedLinks };
}

export async function checkDocumentation(config: ResolvedDocsConfig) {
	return withTemporaryDocs(config, { strict: true }, async ({ outputDir }) => {
		const routes = readMarkdownRoutes(outputDir);
		const apiOk = await apiCheck(config, routes);
		const examplesOk = examplesCheck(config);
		return { ok: apiOk && examplesOk };
	});
}

export async function checkApiDocumentation(config: ResolvedDocsConfig, options: { includeAccessors?: boolean } = {}) {
	return withTemporaryDocs(config, {}, async ({ outputDir }) => ({
		ok: await apiCheck(config, readMarkdownRoutes(outputDir), options),
	}));
}

export async function addApiLinks(config: ResolvedDocsConfig) {
	return withTemporaryDocs(config, {}, async ({ outputDir }) => {
		const routes = readMarkdownRoutes(outputDir);
		const pendingByFile = await collectPendingEdits(config, routes);
		const result = applyPendingEdits(config, pendingByFile);
		console.log(`Inserted ${result.insertedLinks} API reference link(s) in ${result.changedFiles} file(s).`);
		return { ok: true, ...result };
	});
}

export async function generateDocumentation(config: ResolvedDocsConfig) {
	return buildDocs(config, { outputDir: config.outputDir });
}

export async function watchDocumentation(config: ResolvedDocsConfig) {
	return watchDocs(config, { outputDir: config.outputDir });
}
