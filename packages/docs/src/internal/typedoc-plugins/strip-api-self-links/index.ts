import {
	Converter,
	ReflectionKind,
	type Application,
	type Comment,
	type CommentDisplayPart,
	type Reflection,
} from 'typedoc';
import { MarkdownPageEvent, type MarkdownApplication } from 'typedoc-plugin-markdown';

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isHostedApiLink(part: CommentDisplayPart, apiBaseUrl: string): boolean {
	return part.kind === 'inline-tag' && part.tag === '@link' && String(part.target ?? '').startsWith(apiBaseUrl);
}

function stripHostedApiSeeTags(comment: Comment | undefined, apiBaseUrl: string): void {
	if (!comment) {
		return;
	}

	comment.blockTags = comment.blockTags.filter(
		(tag) => tag.tag !== '@see' || !tag.content.some((part) => isHostedApiLink(part, apiBaseUrl))
	);
}

function stripReflectionHostedApiSeeTags(reflection: Reflection, apiBaseUrl: string): void {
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

export function stripHostedApiMarkdownLinks(
	contents: string,
	apiBaseUrl: string,
	stripMode: 'minimal' | 'full'
): string {
	const escapedBaseUrl = escapeRegExp(apiBaseUrl);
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

export function load(
	app: Application | MarkdownApplication,
	options: { apiBaseUrl?: string; stripMode?: 'minimal' | 'full' } = {}
): void {
	const apiBaseUrl = options.apiBaseUrl ?? 'https://code.textmode.art/api/textmode.js';
	const stripMode = options.stripMode ?? 'full';

	app.converter.on(Converter.EVENT_RESOLVE_END, (context) => {
		const reflections = context.project.getReflectionsByKind(ReflectionKind.All);

		for (const reflection of reflections) {
			stripReflectionHostedApiSeeTags(reflection, apiBaseUrl);
		}
	});

	(app as MarkdownApplication).renderer.on(MarkdownPageEvent.END, (page) => {
		if (!page.contents) {
			return;
		}

		page.contents = stripHostedApiMarkdownLinks(page.contents, apiBaseUrl, stripMode);
	});

	app.logger.verbose('[typedoc] Registered hosted API self-link stripper');
}
