import { ReflectionKind, type Reflection } from 'typedoc';

import { API_REFERENCE_CATEGORY, CATEGORY_BY_KIND } from './constants.js';

type MetadataReflection = Pick<Reflection, 'kind' | 'name'> & {
	parent?: MetadataReflection;
	children?: Array<{ kind: ReflectionKind }>;
};

export function getCategoryForKind(kind: ReflectionKind): string {
	return CATEGORY_BY_KIND.get(kind) ?? API_REFERENCE_CATEGORY;
}

export function isInNamespace(model: MetadataReflection): boolean {
	let parent = model.parent;
	while (parent) {
		if (parent.kind === ReflectionKind.Namespace) {
			return true;
		}
		parent = parent.parent;
	}
	return false;
}

export function getNamespacePath(model: MetadataReflection): string | undefined {
	const parts: string[] = [];
	let parent = model.parent;

	while (parent) {
		if (parent.kind === ReflectionKind.Namespace) {
			parts.unshift(parent.name);
		}
		parent = parent.parent;
	}

	return parts.length > 0 ? parts.join('.') : undefined;
}

export function getOwnerName(model: MetadataReflection): string | undefined {
	let parent = model.parent;
	while (parent) {
		if (parent.kind === ReflectionKind.Class || parent.kind === ReflectionKind.Interface) {
			return parent.name;
		}
		parent = parent.parent;
	}

	return undefined;
}

export function getHasConstructor(model: MetadataReflection): boolean | undefined {
	if (model.kind !== ReflectionKind.Class || !('children' in model)) {
		return undefined;
	}

	return model.children?.some((child) => child.kind === ReflectionKind.Constructor);
}

export function getIsInterface(model: MetadataReflection): true | undefined {
	return model.kind === ReflectionKind.Interface ? true : undefined;
}
