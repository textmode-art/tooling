import { Application, TSConfigReader } from 'typedoc';
import { load as loadFrontmatter } from 'typedoc-plugin-frontmatter';
import { load as loadMarkdown } from 'typedoc-plugin-markdown';
import { load as loadVitepressTheme } from 'typedoc-vitepress-theme';

import { load as loadAccessorDocsNormalizer } from './typedoc-plugins/accessor-docs-normalizer/index.js';
import { load as loadMemberPages } from './typedoc-plugins/all-member-pages-router/index.js';
import { load as loadApiFrontmatter } from './typedoc-plugins/api-frontmatter/index.js';
import { load as loadCodeExamples } from './typedoc-plugins/include-code-examples/index.js';
import { load as loadSelfLinkStripper } from './typedoc-plugins/strip-api-self-links/index.js';
import { DEFAULT_TYPEDOC_OPTIONS } from './config.js';

const BASE_TYPEDOC_OPTIONS = {
	readme: 'none',
	excludeInternal: true,
	excludePrivate: true,
	excludeProtected: true,
	excludeExternals: false,
	includeVersion: false,
	disableSources: true,
	useCodeBlocks: true,
	jsDocCompatibility: {
		exampleTag: false,
	},
	exclude: ['**/node_modules/**'],
	...DEFAULT_TYPEDOC_OPTIONS,
	logLevel: 'Verbose',
	frontmatterGlobals: {
		layout: 'doc',
		editLink: true,
	},
	frontmatterCommentTags: ['author', 'since', 'deprecated'],
	preserveFrontmatterCommentTags: false,
	frontmatterNamingConvention: 'camelCase',
	indexFormat: 'table',
	parametersFormat: 'table',
	interfacePropertiesFormat: 'table',
	enumMembersFormat: 'list',
	propertyMembersFormat: 'table',
	typeDeclarationFormat: 'table',
	cleanOutputDir: true,
};

function pluginInitializers(config) {
	const plugins = [loadMarkdown, loadFrontmatter, loadVitepressTheme, loadAccessorDocsNormalizer];

	if (config.memberPageKinds.length > 0) {
		plugins.push(function textmodeMemberPages(app) {
			loadMemberPages(app, { memberPageKinds: config.memberPageKinds });
		});
	}

	plugins.push(
		function textmodeSelfLinkStripper(app) {
			loadSelfLinkStripper(app, {
				apiBaseUrl: config.apiBaseUrl,
				stripMode: config.stripApiSelfLinks,
			});
		},
		loadCodeExamples,
		function textmodeApiFrontmatter(app) {
			loadApiFrontmatter(app, { packageDescription: config.packageDescription });
		}
	);

	return plugins;
}

function applicationOptions(config, { outputDir, strict = false, watch = false } = {}) {
	return {
		...BASE_TYPEDOC_OPTIONS,
		...config.typedoc,
		entryPoints: config.entryPoints,
		entryPointStrategy: 'resolve',
		tsconfig: config.tsconfig,
		out: outputDir ?? config.outputDir,
		name: config.packageName,
		emit: 'docs',
		watch,
		plugin: pluginInitializers(config),
		...(config.memberPageKinds.length > 0 ? { router: 'all-member-pages' } : {}),
		treatWarningsAsErrors: strict,
		treatValidationWarningsAsErrors: strict,
	};
}

export async function createDocsApplication(config, options = {}) {
	return Application.bootstrapWithPlugins(applicationOptions(config, options), [new TSConfigReader()]);
}

export async function buildDocs(config, { outputDir, strict = false } = {}) {
	const app = await createDocsApplication(config, { outputDir, strict });
	const project = await app.convert();
	if (!project || app.logger.hasErrors()) {
		return { app, project, ok: false };
	}

	app.validate(project);
	if (app.logger.hasErrors()) {
		return { app, project, ok: false };
	}

	await app.generateOutputs(project);
	return { app, project, ok: !app.logger.hasErrors() };
}

export async function watchDocs(config, { outputDir } = {}) {
	const app = await createDocsApplication(config, { outputDir, watch: true });
	const started = await app.convertAndWatch(async (project) => {
		app.validate(project);
		if (!app.logger.hasErrors()) {
			await app.generateOutputs(project);
		}
	});
	return { app, ok: started };
}

export async function loadEntryPointProject({ entryPoint, tsconfig, packageName }) {
	const app = await Application.bootstrap(
		{
			entryPoints: [entryPoint],
			entryPointStrategy: 'resolve',
			tsconfig,
			name: packageName,
			excludeInternal: true,
			excludePrivate: true,
			excludeProtected: true,
			readme: 'none',
			emit: 'none',
			logLevel: 'Error',
		},
		[new TSConfigReader()]
	);
	const project = await app.convert();
	if (!project || app.logger.hasErrors()) {
		throw new Error(`TypeDoc failed to resolve ${entryPoint}.`);
	}
	return project;
}
