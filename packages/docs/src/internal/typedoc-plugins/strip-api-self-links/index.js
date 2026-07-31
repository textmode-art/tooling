// @ts-check

import { Converter, ReflectionKind } from 'typedoc';
import { MarkdownPageEvent } from 'typedoc-plugin-markdown';

/**
 * Check whether a comment display part links to the hosted textmode.js API.
 *
 * @param {import('typedoc').CommentDisplayPart} part
 * @param {string} apiBaseUrl
 * @returns {boolean}
 */
function isHostedApiLink(part, apiBaseUrl) {
	return part.kind === 'inline-tag' && part.tag === '@link' && String(part.target ?? '').startsWith(apiBaseUrl);
}

/**
 * Remove `@see` tags that point back to the generated API site itself.
 *
 * These links are useful in emitted declaration hover docs, but they are redundant
 * inside the TypeDoc API pages hosted at the same URLs.
 *
 * @param {import('typedoc').Comment | undefined} comment
 * @param {string} apiBaseUrl
 * @returns {void}
 */
function stripHostedApiSeeTags(comment, apiBaseUrl) {
	if (!comment) {
		return;
	}

	comment.blockTags = comment.blockTags.filter(
		(tag) => tag.tag !== '@see' || !tag.content.some((part) => isHostedApiLink(part, apiBaseUrl))
	);
}

/**
 * @param {import('typedoc').Reflection} reflection
 * @param {string} apiBaseUrl
 * @returns {void}
 */
function stripReflectionHostedApiSeeTags(reflection, apiBaseUrl) {
	stripHostedApiSeeTags(reflection.comment, apiBaseUrl);

	if (!reflection.isDeclaration()) {
		return;
	}

	for (const signature of reflection.signatures ?? []) {
		stripHostedApiSeeTags(signature.comment, apiBaseUrl);
	}

	stripHostedApiSeeTags(reflection.getSignature?.comment, apiBaseUrl);
	stripHostedApiSeeTags(reflection.setSignature?.comment, apiBaseUrl);
}

/**
 * Remove generated Markdown links back to the same hosted API reference.
 *
 * @param {string} contents
 * @param {string} apiBaseUrl
 * @param {'minimal' | 'full'} stripMode
 * @returns {string}
 */
function stripHostedApiMarkdownLinks(contents, apiBaseUrl, stripMode) {
	const escapedBaseUrl = apiBaseUrl.replaceAll('.', '\\.');
	const hostedApiLinkPattern = `\\[[^\\]]+ API reference\\]\\(${escapedBaseUrl}[^)]*\\)`;
	const standaloneSeeSection = new RegExp(`\\n#{2,6} See\\n\\n${hostedApiLinkPattern}\\n`, 'g');
	const inlineSeeLink = new RegExp(`\\s*\\*\\*See\\*\\*\\s*${hostedApiLinkPattern}`, 'g');
	const standaloneLinkLine =
		stripMode === 'minimal'
			? new RegExp(`^${hostedApiLinkPattern}\\n`, 'gm')
			: new RegExp(`^\\s*${hostedApiLinkPattern}\\n?`, 'gm');

	let nextContents = contents
		.replace(standaloneSeeSection, '\n')
		.replace(inlineSeeLink, '')
		.replace(standaloneLinkLine, '');

	if (stripMode === 'full') {
		const listItemLinkLine = new RegExp(`^\\s*-\\s*${hostedApiLinkPattern}\\n?`, 'gm');
		const emptySeeSection = /\n#{2,6} See\n(?:\s*\n)+(?=#{1,6}\s|\n*$)/g;
		nextContents = nextContents.replace(listItemLinkLine, '').replace(emptySeeSection, '\n');
	}

	return nextContents;
}

/**
 * TypeDoc plugin load function.
 *
 * @param {import('typedoc').Application} app
 * @param {{ apiBaseUrl?: string, stripMode?: 'minimal' | 'full' }} [options]
 * @returns {void}
 */
export function load(app, options = {}) {
	const apiBaseUrl = options.apiBaseUrl ?? 'https://code.textmode.art/api/textmode.js';
	const stripMode = options.stripMode ?? 'full';

	app.converter.on(Converter.EVENT_RESOLVE_END, (context) => {
		const reflections = context.project.getReflectionsByKind(ReflectionKind.All);

		for (const reflection of reflections) {
			stripReflectionHostedApiSeeTags(reflection, apiBaseUrl);
		}
	});

	app.renderer.on(MarkdownPageEvent.END, (page) => {
		if (!page.contents) {
			return;
		}

		page.contents = stripHostedApiMarkdownLinks(page.contents, apiBaseUrl, stripMode);
	});

	app.logger.verbose('[typedoc] Registered hosted API self-link stripper');
}
