import type { Reflection, ReflectionKind } from 'typedoc';

import { MEMBER_DIRECTORIES } from './constants.js';

export interface MemberDirectoryRouter {
	getIdealBaseName(reflection: Reflection): string;
}

export interface ReflectionAliasRouter {
	getReflectionAlias(reflection: Reflection): string;
}

export function getMemberDirectoryName(kind: ReflectionKind): string | undefined {
	return MEMBER_DIRECTORIES.get(kind);
}

export function getDirectMemberDirectory(router: MemberDirectoryRouter, reflection: Reflection): string {
	const directory = getMemberDirectoryName(reflection.kind);
	return `${router.getIdealBaseName(reflection.parent!)}/${directory ?? ''}`;
}

export function getReflectionFileName(router: ReflectionAliasRouter, reflection: Reflection): string {
	return router.getReflectionAlias(reflection);
}
