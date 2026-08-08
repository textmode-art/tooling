// @ts-check

import { ReflectionKind } from 'typedoc';

export const ROUTER_NAME = 'all-member-pages';

export const ALWAYS_OWN_PAGE_KIND_NAMES = ['Module', 'Namespace', 'Document'];

export const MAX_INLINE_SANDPACK_EXAMPLES = 3;

export const MEMBER_PAGE_OWNER_KINDS = new Set([ReflectionKind.Class, ReflectionKind.Interface]);

export const MEMBER_PAGE_KINDS = new Set([ReflectionKind.Method, ReflectionKind.Property, ReflectionKind.Accessor]);

export const MEMBER_DIRECTORIES = new Map([
	[ReflectionKind.Method, 'methods'],
	[ReflectionKind.Property, 'properties'],
	[ReflectionKind.Accessor, 'accessors'],
]);

const MEMBER_KIND_BY_NAME = new Map([
	['method', ReflectionKind.Method],
	['property', ReflectionKind.Property],
	['accessor', ReflectionKind.Accessor],
]);

/**
 * @param {string[]} memberPageKindNames
 * @returns {void}
 */
export function configureMemberPages(memberPageKindNames) {
	MEMBER_PAGE_KINDS.clear();
	MEMBER_DIRECTORIES.clear();

	const normalizedMemberPageKindNames = Array.isArray(memberPageKindNames)
		? memberPageKindNames
		: String(memberPageKindNames).split(',');

	for (const memberPageKindName of normalizedMemberPageKindNames) {
		const kind = MEMBER_KIND_BY_NAME.get(String(memberPageKindName).toLowerCase());

		if (kind === undefined) {
			continue;
		}

		MEMBER_PAGE_KINDS.add(kind);
	}

	if (MEMBER_PAGE_KINDS.has(ReflectionKind.Method)) {
		MEMBER_DIRECTORIES.set(ReflectionKind.Method, 'methods');
	}
	if (MEMBER_PAGE_KINDS.has(ReflectionKind.Property)) {
		MEMBER_DIRECTORIES.set(ReflectionKind.Property, 'properties');
	}
	if (MEMBER_PAGE_KINDS.has(ReflectionKind.Accessor)) {
		MEMBER_DIRECTORIES.set(ReflectionKind.Accessor, 'accessors');
	}
}
