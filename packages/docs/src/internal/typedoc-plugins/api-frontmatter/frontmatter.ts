import { ReflectionKind, type Reflection } from 'typedoc';

import { extractDescription } from './descriptions.js';
import type { LibraryContext } from './library-context.js';
import {
	getCategoryForKind,
	getHasConstructor,
	getIsInterface,
	getNamespacePath,
	getOwnerName,
	isInNamespace,
} from './reflection-metadata.js';

export function removeUndefinedValues(frontmatter: Record<string, unknown>): Record<string, unknown> {
	for (const key of Object.keys(frontmatter)) {
		if (frontmatter[key] === undefined) {
			delete frontmatter[key];
		}
	}

	return frontmatter;
}

export function buildApiFrontmatter(
	model: Reflection,
	existingFrontmatter: Record<string, unknown>,
	library: LibraryContext
): Record<string, unknown> {
	const kind = model.kind;

	return removeUndefinedValues({
		...existingFrontmatter,
		title: model.name,
		description: extractDescription(model, library),
		category: getCategoryForKind(kind),
		api: true,
		owner: getOwnerName(model),
		namespace: isInNamespace(model) ? getNamespacePath(model) : undefined,
		kind: ReflectionKind[kind],
		ecosystem: library.ecosystem !== library.name ? library.ecosystem : undefined,
		lastModified: existingFrontmatter.lastModified,
		hasConstructor: getHasConstructor(model),
		isInterface: getIsInterface(model),
	});
}
