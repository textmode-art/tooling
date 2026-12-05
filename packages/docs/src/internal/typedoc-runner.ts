import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { Application, TSConfigReader, type ProjectReflection } from 'typedoc';
import { load as loadFrontmatter } from 'typedoc-plugin-frontmatter';
import { load as loadMarkdown } from 'typedoc-plugin-markdown';
import { load as loadVitepressTheme } from 'typedoc-vitepress-theme';

import { DEFAULT_TYPEDOC_OPTIONS, type ResolvedDocsConfig } from './config.js';
import { load as loadAccessorDocsNormalizer } from './typedoc-plugins/accessor-docs-normalizer/index.js';
import { load as loadMemberPages } from './typedoc-plugins/all-member-pages-router/index.js';
import { load as loadApiFrontmatter } from './typedoc-plugins/api-frontmatter/index.js';
import { load as loadCodeExamples } from './typedoc-plugins/include-code-examples/index.js';
import { load as loadSelfLinkStripper } from './typedoc-plugins/strip-api-self-links/index.js';

export type DocsApplicationConfig = Pick<
	ResolvedDocsConfig,
	| 'projectRoot'
	| 'entryPoints'
	| 'tsconfig'
	| 'outputDir'
	| 'packageName'
	| 'packageDescription'
	| 'apiBaseUrl'
	| 'memberPageKinds'
	| 'stripApiSelfLinks'
	| 'typedoc'
> & {
	editLink?: boolean;
};

const BASE_TYPEDOC_OPTIONS: Record<string, unknown> = {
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

function pluginInitializers(config: DocsApplicationConfig): Array<(app: Application) => void> {
	const plugins: Array<(app: Application) => void> = [
		loadMarkdown as unknown as (app: Application) => void,
		loadFrontmatter as unknown as (app: Application) => void,
		loadVitepressTheme as unknown as (app: Application) => void,
		loadAccessorDocsNormalizer,
	];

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

function createEntrypointTsconfig({
	tsconfig,
	projectRoot,
	entryPoints,
}: {
	tsconfig: string;
	projectRoot: string;
	entryPoints: readonly string[];
}): { configPath: string; cleanup: () => void } {
	const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-docs-tsconfig-'));
	const configPath = path.join(temporaryDirectory, 'tsconfig.json');
	fs.writeFileSync(
		configPath,
		`${JSON.stringify(
			{
				extends: tsconfig,
				compilerOptions: {
					noEmit: true,
					rootDir: projectRoot,
					types: [],
				},
				files: entryPoints,
			},
			null,
			2
		)}\n`
	);
	return {
		configPath,
		cleanup() {
			fs.rmSync(temporaryDirectory, { recursive: true, force: true });
		},
	};
}

function applicationOptions(
	config: DocsApplicationConfig,
	{ outputDir, strict = false, watch = false }: { outputDir?: string; strict?: boolean; watch?: boolean } = {}
): Record<string, unknown> {
	const { compilerOptions = {}, ...typedocOptions } = config.typedoc;
	return {
		...BASE_TYPEDOC_OPTIONS,
		frontmatterGlobals: {
			layout: 'doc',
			editLink: config.editLink ?? false,
		},
		...typedocOptions,
		entryPoints: config.entryPoints,
		entryPointStrategy: 'resolve',
		tsconfig: config.tsconfig,
		compilerOptions: {
			...(compilerOptions as Record<string, unknown>),
			noEmit: true,
			rootDir: config.projectRoot,
		},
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

export async function createDocsApplication(
	config: DocsApplicationConfig,
	options: { outputDir?: string; strict?: boolean; watch?: boolean } = {}
): Promise<Application> {
	const temporaryConfig = createEntrypointTsconfig({
		tsconfig: config.tsconfig,
		projectRoot: config.projectRoot,
		entryPoints: config.entryPoints,
	});
	try {
		const app = await Application.bootstrapWithPlugins(
			applicationOptions({ ...config, tsconfig: temporaryConfig.configPath }, options) as never,
			[new TSConfigReader()]
		);
		if (options.watch) {
			// TypeDoc rereads the temporary config during watch rebuilds.
			process.once('exit', temporaryConfig.cleanup);
		} else {
			temporaryConfig.cleanup();
		}
		return app;
	} catch (error) {
		temporaryConfig.cleanup();
		throw error;
	}
}

export async function buildDocs(
	config: DocsApplicationConfig,
	{ outputDir, strict = false }: { outputDir?: string; strict?: boolean } = {}
): Promise<{ app: Application; project: ProjectReflection | undefined; ok: boolean }> {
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

export async function watchDocs(
	config: DocsApplicationConfig,
	{ outputDir }: { outputDir?: string } = {}
): Promise<{ app: Application; ok: boolean }> {
	const app = await createDocsApplication(config, { outputDir, watch: true });
	const started = await app.convertAndWatch(async (project) => {
		app.validate(project);
		if (!app.logger.hasErrors()) {
			await app.generateOutputs(project);
		}
	});
	return { app, ok: Boolean(started) };
}

export async function loadEntryPointProject({
	entryPoint,
	tsconfig,
	packageName,
	projectRoot,
}: {
	entryPoint: string;
	tsconfig: string;
	packageName: string;
	projectRoot: string;
}): Promise<ProjectReflection> {
	const temporaryConfig = createEntrypointTsconfig({ tsconfig, projectRoot, entryPoints: [entryPoint] });
	let app: Application;
	try {
		app = await Application.bootstrap(
			{
				entryPoints: [entryPoint],
				entryPointStrategy: 'resolve',
				tsconfig: temporaryConfig.configPath,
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
	} finally {
		temporaryConfig.cleanup();
	}
	const project = await app.convert();
	if (!project || app.logger.hasErrors()) {
		throw new Error(`TypeDoc failed to resolve ${entryPoint}.`);
	}
	return project;
}
