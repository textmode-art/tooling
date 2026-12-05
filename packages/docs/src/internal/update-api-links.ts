import fs from 'node:fs';

import type { ResolvedDocsConfig } from './config.js';
import { createApiLinkTargets } from './lib/api-doc-checks.js';
import { findJsdocBeforeLine, getLineStartOffsets, upsertSeeLine } from './lib/jsdoc-comments.js';
import { getIncludedReflections, shouldProcessEntryPointReflection, sourceIsInRoots } from './lib/reflection-policy.js';
import { reflectionKindsMask } from './reflection-kinds.js';
import { loadEntryPointProject } from './typedoc-runner.js';

interface ApiLinkEdit {
	line: number;
	seeLine: string;
}

async function collectApiLinkEdits(
	config: ResolvedDocsConfig,
	routes: ReadonlySet<string>
): Promise<Map<string, ApiLinkEdit[]>> {
	const editsByFile = new Map<string, ApiLinkEdit[]>();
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
				const entries = editsByFile.get(target.source.fullFileName) ?? [];
				entries.push({ line: target.source.line, seeLine: target.seeLine });
				editsByFile.set(target.source.fullFileName, entries);
			}
		}
	}
	return editsByFile;
}

function writeApiLinkEdits(
	config: ResolvedDocsConfig,
	editsByFile: ReadonlyMap<string, ApiLinkEdit[]>
): { changedFiles: number; insertedLinks: number } {
	let changedFiles = 0;
	let insertedLinks = 0;

	for (const [fileName, entries] of editsByFile) {
		const originalText = fs.readFileSync(fileName, 'utf8');
		let text = originalText;
		const uniqueEntries = Array.from(
			new Map(entries.map((entry) => [`${entry.line}\0${entry.seeLine}`, entry])).values()
		);
		// Edit from the end of the file so earlier source line numbers stay valid.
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

/** Update JSDoc links inside the configured source roots using the generated API routes. */
export async function updateApiLinks(config: ResolvedDocsConfig, routes: ReadonlySet<string>) {
	return writeApiLinkEdits(config, await collectApiLinkEdits(config, routes));
}
