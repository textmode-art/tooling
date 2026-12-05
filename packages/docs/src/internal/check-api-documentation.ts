import path from 'node:path';

import { ReflectionKind } from 'typedoc';

import type { ResolvedDocsConfig } from './config.js';
import { collectApiDocIssues, countApiDocIssues } from './lib/api-doc-checks.js';
import { getIncludedReflections } from './lib/reflection-policy.js';
import { renderIssueSection } from './lib/reporting.js';
import { reflectionKindsMask, withAccessorKind } from './reflection-kinds.js';
import { loadEntryPointProject } from './typedoc-runner.js';

function resolveCheckKindMasks(config: ResolvedDocsConfig, includeAccessors: boolean) {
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

async function loadApiCheckProjects(config: ResolvedDocsConfig) {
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

export async function checkApiDocumentationPolicy(
	config: ResolvedDocsConfig,
	routes: ReadonlySet<string>,
	{ includeAccessors = false }: { includeAccessors?: boolean } = {}
): Promise<boolean> {
	const projects = await loadApiCheckProjects(config);
	const kinds = resolveCheckKindMasks(config, includeAccessors);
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
