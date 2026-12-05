import type { Application, Reflection } from 'typedoc';
import { MarkdownPageEvent, type MarkdownApplication } from 'typedoc-plugin-markdown';

import { buildApiFrontmatter } from './frontmatter.js';
import { extractLibraryContext, type LibraryContext } from './library-context.js';

export function load(app: Application | MarkdownApplication, options: { packageDescription?: string } = {}): void {
	app.logger.verbose('[frontmatter] Registered textmode.js API frontmatter plugin');

	let libraryContext: LibraryContext | null = null;

	(app as MarkdownApplication).renderer.on(MarkdownPageEvent.BEGIN, (page) => {
		if (!page.model || !('kind' in page.model)) {
			return;
		}

		if (!libraryContext) {
			libraryContext = extractLibraryContext(page.project, options.packageDescription);
			app.logger.verbose(
				`[frontmatter] Library: ${libraryContext.name} (ecosystem: ${libraryContext.ecosystem})`
			);
		}

		const pageWithFrontmatter = page as unknown as { frontmatter?: Record<string, unknown> };
		pageWithFrontmatter.frontmatter = buildApiFrontmatter(
			page.model as Reflection,
			pageWithFrontmatter.frontmatter ?? {},
			libraryContext
		);
	});
}
