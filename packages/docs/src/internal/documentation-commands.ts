import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { checkApiDocumentationPolicy } from './check-api-documentation.js';
import { checkExampleSketches } from './check-example-sketches.js';
import type { ResolvedDocsConfig } from './config.js';
import { readMarkdownRoutes } from './lib/api-doc-routes.js';
import { buildDocs } from './typedoc-runner.js';
import { updateApiLinks } from './update-api-links.js';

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

export async function checkDocumentation(config: ResolvedDocsConfig) {
	return withTemporaryDocs(config, { strict: true }, async ({ outputDir }) => {
		const routes = readMarkdownRoutes(outputDir);
		const apiOk = await checkApiDocumentationPolicy(config, routes);
		const examplesOk = checkExampleSketches(config);
		return { ok: apiOk && examplesOk };
	});
}

export async function checkApiDocumentation(config: ResolvedDocsConfig, options: { includeAccessors?: boolean } = {}) {
	return withTemporaryDocs(config, {}, async ({ outputDir }) => ({
		ok: await checkApiDocumentationPolicy(config, readMarkdownRoutes(outputDir), options),
	}));
}

export async function addApiLinks(config: ResolvedDocsConfig) {
	return withTemporaryDocs(config, {}, async ({ outputDir }) => {
		const routes = readMarkdownRoutes(outputDir);
		const result = await updateApiLinks(config, routes);
		console.log(`Inserted ${result.insertedLinks} API reference link(s) in ${result.changedFiles} file(s).`);
		return { ok: true, ...result };
	});
}
