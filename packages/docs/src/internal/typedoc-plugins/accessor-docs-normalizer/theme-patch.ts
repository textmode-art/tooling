import type { Reflection } from 'typedoc';
import { MarkdownTheme, type MarkdownPageEvent, type MarkdownThemeContext } from 'typedoc-plugin-markdown';

let isPatched = false;

/**
 * Patch `typedoc-plugin-markdown`'s theme render-context factory once per process.
 */
export function patchMarkdownThemeRenderContext(
	createContext: (theme: MarkdownTheme, page: MarkdownPageEvent<Reflection>) => MarkdownThemeContext
): boolean {
	if (isPatched) {
		return false;
	}

	MarkdownTheme.prototype.getRenderContext = function (page) {
		return createContext(this, page);
	};
	isPatched = true;

	return true;
}
