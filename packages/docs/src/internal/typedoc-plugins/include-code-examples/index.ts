import type { Application } from 'typedoc';
import { MarkdownPageEvent, type MarkdownApplication } from 'typedoc-plugin-markdown';

import { transformExampleCodeBlocks } from './transform-markdown.js';

export function load(app: Application | MarkdownApplication): void {
	(app as MarkdownApplication).renderer.on(MarkdownPageEvent.END, (page) => {
		if (!page.contents) {
			return;
		}

		page.contents = transformExampleCodeBlocks(page.contents);
	});

	app.logger.verbose('[typedoc] Registered includeCode example normalizer');
}
