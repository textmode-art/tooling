import { ReflectionKind, type Comment, type Reflection } from 'typedoc';

import {
	DEFAULT_DESCRIPTION_TEMPLATE,
	DESCRIPTION_MAX_LENGTH,
	DESCRIPTION_TEMPLATE_BY_KIND,
	DESCRIPTION_TRUNCATION_SUFFIX,
} from './constants.js';
import type { LibraryContext } from './library-context.js';

type DescribableReflection = Pick<Reflection, 'kind' | 'name' | 'comment'> & {
	signatures?: Array<{ comment?: Comment }>;
	getSignature?: { comment?: Comment };
	setSignature?: { comment?: Comment };
};

export function sanitizeForYaml(text: string): string {
	return text
		.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
		.replace(/https?:\/\/[^\s]+/g, '')
		.replace(/`([^`]+)`/g, '$1')
		.replace(/\s+/g, ' ')
		.trim();
}

export function generateFallbackDescription(model: DescribableReflection, library: LibraryContext): string {
	const kind = model.kind;
	const name = model.name;

	if ((kind === ReflectionKind.Project || kind === ReflectionKind.Module) && name === library.name) {
		return library.description;
	}

	const template = DESCRIPTION_TEMPLATE_BY_KIND.get(kind) ?? DEFAULT_DESCRIPTION_TEMPLATE;

	return template.replace('{name}', name).replace('{library}', library.name);
}

export function extractDescription(model: DescribableReflection, library: LibraryContext): string {
	if (
		(model.kind === ReflectionKind.Project || model.kind === ReflectionKind.Module) &&
		model.name === library.name
	) {
		return library.description;
	}

	const comment =
		model.comment ?? model.signatures?.[0]?.comment ?? model.getSignature?.comment ?? model.setSignature?.comment;

	if (comment?.summary) {
		const summary = comment.summary
			.map((part) => part.text || '')
			.join('')
			.trim();

		if (summary) {
			const firstParagraph = summary.split(/\n\s*\n/)[0].trim();
			const sanitized = sanitizeForYaml(firstParagraph);

			if (sanitized.length > DESCRIPTION_MAX_LENGTH) {
				return (
					sanitized.substring(0, DESCRIPTION_MAX_LENGTH - DESCRIPTION_TRUNCATION_SUFFIX.length) +
					DESCRIPTION_TRUNCATION_SUFFIX
				);
			}

			return sanitized;
		}
	}

	return generateFallbackDescription(model, library);
}
