import type { Application, Options, Reflection } from 'typedoc';
import { MarkdownTheme, MarkdownThemeContext, type MarkdownPageEvent } from 'typedoc-plugin-markdown';

import { normalizeAccessorComments } from './accessor-comments.js';
import { renderAccessorDocs } from './render-accessor.js';
import { patchMarkdownThemeRenderContext } from './theme-patch.js';

class AccessorDocsMarkdownThemeContext extends MarkdownThemeContext {
	constructor(theme: MarkdownTheme, page: MarkdownPageEvent<Reflection>, options: Options) {
		super(theme, page, options);
		normalizeAccessorComments(page.model);
		this.partials.accessor = (accessor, partialOptions) => renderAccessorDocs(this, accessor, partialOptions);
	}
}

export function load(app: Application): void {
	patchMarkdownThemeRenderContext(
		(theme, page) => new AccessorDocsMarkdownThemeContext(theme, page, theme.application.options)
	);

	app.logger.verbose('[typedoc] Registered accessor docs normalizer');
}
