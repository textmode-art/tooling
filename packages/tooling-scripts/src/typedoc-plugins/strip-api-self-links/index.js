// @ts-check

import { Converter, ParameterType, ReflectionKind } from 'typedoc';
import { MarkdownPageEvent } from 'typedoc-plugin-markdown';

let apiBaseUrl = 'https://code.textmode.art/api/textmode.js';
let stripMode = 'full';

/**
 * Check whether a comment display part links to the hosted textmode.js API.
 *
 * @param {import('typedoc').CommentDisplayPart} part
 * @returns {boolean}
 */
function isHostedApiLink(part) {
	return part.kind === 'inline-tag' && part.tag === '@link' && String(part.target ?? '').startsWith(apiBaseUrl);
}

/**
 * Remove `@see` tags that point back to the generated API site itself.
 *
 * These links are useful in emitted declaration hover docs, but they are redundant
 * inside the TypeDoc API pages hosted at the same URLs.
 *
 * @param {import('typedoc').Comment | undefined} comment
 * @returns {void}
 */
function stripHostedApiSeeTags(comment) {
	if (!comment) {
		return;
	}

	comment.blockTags = comment.blockTags.filter(
		(tag) => tag.tag !== '@see' || !tag.content.some((part) => isHostedApiLink(part))
	);
}

/**
 * @param {import('typedoc').Reflection} reflection
 * @returns {void}
 */
function stripReflectionHostedApiSeeTags(reflection) {
	stripHostedApiSeeTags(reflection.comment);

	if (!reflection.isDeclaration()) {
		return;
	}

	for (const signature of reflection.signatures ?? []) {
		stripHostedApiSeeTags(signature.comment);
	}

	stripHostedApiSeeTags(reflection.getSignature?.comment);
	stripHostedApiSeeTags(reflection.setSignature?.comment);
}

/**
 * Remove generated Markdown links back to the same hosted API reference.
 *
 * @param {string} contents
 * @returns {string}
 */
function stripHostedApiMarkdownLinks(contents) {
	const escapedBaseUrl = apiBaseUrl.replaceAll('.', '\\.');
	const hostedApiLinkPattern = `\\[[^\\]]+ API reference\\]\\(${escapedBaseUrl}[^)]*\\)`;
	const standaloneSeeSection = new RegExp(`\\n#{2,6} See\\n\\n${hostedApiLinkPattern}\\n`, 'g');
	const inlineSeeLink = new RegExp(`\\s*\\*\\*See\\*\\*\\s*${hostedApiLinkPattern}`, 'g');
	const standaloneLinkLine =
		stripMode === 'minimal'
			? new RegExp(`^${hostedApiLinkPattern}\\n`, 'gm')
			: new RegExp(`^\\s*${hostedApiLinkPattern}\\n?`, 'gm');

	let nextContents = contents.replace(standaloneSeeSection, '\n').replace(inlineSeeLink, '').replace(standaloneLinkLine, '');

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
 * @returns {void}
 */
export function load(app) {
	app.options.addDeclaration({
		name: 'textmodeApiBaseUrl',
		help: 'Base URL of the hosted textmode API for self-link stripping.',
		type: ParameterType.String,
		defaultValue: apiBaseUrl,
	});
	app.options.addDeclaration({
		name: 'textmodeStripApiSelfLinksMode',
		help: 'Hosted API self-link Markdown stripping mode.',
		type: ParameterType.String,
		defaultValue: stripMode,
	});

	app.converter.on(Converter.EVENT_BEGIN, () => {
		apiBaseUrl = app.options.getValue('textmodeApiBaseUrl');
		stripMode = app.options.getValue('textmodeStripApiSelfLinksMode');
	});

	app.converter.on(Converter.EVENT_RESOLVE_END, (context) => {
		const reflections = context.project.getReflectionsByKind(ReflectionKind.All);

		for (const reflection of reflections) {
			stripReflectionHostedApiSeeTags(reflection);
		}
	});

	app.renderer.on(MarkdownPageEvent.END, (page) => {
		if (!page.contents) {
			return;
		}

		page.contents = stripHostedApiMarkdownLinks(page.contents);
	});

	app.logger.verbose('[typedoc] Registered hosted API self-link stripper');
}
