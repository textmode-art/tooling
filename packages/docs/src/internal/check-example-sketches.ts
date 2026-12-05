import fs from 'node:fs';
import path from 'node:path';

import { analyzeExampleSource } from '../example-quality.js';
import type { ResolvedDocsConfig } from './config.js';
import {
	inspectExamplesManifest,
	readExamplesIndex,
	readExamplesManifest,
	validateExamplesGallery,
} from './lib/example-checks.js';
import { renderList } from './lib/reporting.js';

export function checkExampleSketches(config: ResolvedDocsConfig): boolean {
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
	const { examples, issues: manifestIssues } = inspectExamplesManifest(manifest, {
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
		// The CLI prints the general visual review reminder once after the checks.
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
