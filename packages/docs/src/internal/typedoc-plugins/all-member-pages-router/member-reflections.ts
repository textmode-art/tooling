import { ReflectionKind, type DeclarationReflection, type Reflection } from 'typedoc';

import {
	ALWAYS_OWN_PAGE_KIND_NAMES,
	MAX_INLINE_SANDPACK_EXAMPLES,
	MEMBER_PAGE_KINDS,
	MEMBER_PAGE_OWNER_KINDS,
} from './constants.js';

export interface OwnPagePolicyRouter {
	membersWithOwnFile: string[];
	kindsToString: Map<ReflectionKind, string>;
}

type ReflectionLike = Reflection & {
	signatures?: Reflection[];
	getSignature?: Reflection;
	setSignature?: Reflection;
	children?: Reflection[];
};

function getOwnSandpackExamples(reflection: Reflection | undefined): string[] {
	return (reflection?.comment?.blockTags || []).flatMap((tag) => {
		if (tag.tag !== '@example') {
			return [];
		}

		const content = (tag.content || []).map((part) => part.text).join('');
		return /```(?:js|javascript|jsx|ts|typescript|tsx)\b/i.test(content) && /@title\b/.test(content)
			? [content]
			: [];
	});
}

function countReflectionSandpackExamples(reflection: ReflectionLike): number {
	const examples = new Set([
		...getOwnSandpackExamples(reflection),
		...(reflection.signatures || []).flatMap((signature) => getOwnSandpackExamples(signature)),
		...getOwnSandpackExamples(reflection.getSignature),
		...getOwnSandpackExamples(reflection.setSignature),
	]);

	return examples.size;
}

function isPropertyLikeReflection(reflection: Reflection): boolean {
	return reflection.kind === ReflectionKind.Property || reflection.kind === ReflectionKind.Accessor;
}

function isSandpackThresholdMemberReflection(reflection: ReflectionLike): boolean {
	return (
		(reflection.kind === ReflectionKind.Method || isPropertyLikeReflection(reflection)) &&
		countReflectionSandpackExamples(reflection) > 0
	);
}

function countInlineMemberSandpackExamples(owner: ReflectionLike): number {
	return (owner.children || [])
		.filter((child) => isSandpackThresholdMemberReflection(child as ReflectionLike))
		.reduce((count, member) => count + countReflectionSandpackExamples(member as ReflectionLike), 0);
}

function shouldRenderMemberPages(owner: ReflectionLike | undefined): boolean {
	if (!owner || !MEMBER_PAGE_OWNER_KINDS.has(owner.kind)) {
		return false;
	}

	const inlineExampleCount = countReflectionSandpackExamples(owner) + countInlineMemberSandpackExamples(owner);
	return inlineExampleCount > MAX_INLINE_SANDPACK_EXAMPLES;
}

function isDirectManagedMemberReflection(reflection: Reflection | undefined): reflection is DeclarationReflection {
	return Boolean(
		reflection?.parent &&
		MEMBER_PAGE_OWNER_KINDS.has(reflection.parent.kind) &&
		MEMBER_PAGE_KINDS.has(reflection.kind)
	);
}

function shouldSuppressDefaultDirectMemberPagePolicy(): boolean {
	return MEMBER_PAGE_KINDS.has(ReflectionKind.Property) || MEMBER_PAGE_KINDS.has(ReflectionKind.Accessor);
}

function shouldRenderAllDirectMethodPages(): boolean {
	return MEMBER_PAGE_KINDS.size === 1 && MEMBER_PAGE_KINDS.has(ReflectionKind.Method);
}

export function isDirectMemberPageReflection(reflection: Reflection | undefined): boolean {
	if (
		shouldRenderAllDirectMethodPages() &&
		reflection?.parent &&
		MEMBER_PAGE_OWNER_KINDS.has(reflection.parent.kind) &&
		reflection.kind === ReflectionKind.Method
	) {
		return true;
	}

	if (!isDirectManagedMemberReflection(reflection) || !shouldRenderMemberPages(reflection.parent as ReflectionLike)) {
		return false;
	}

	if (reflection.kind === ReflectionKind.Method) {
		return true;
	}

	return isSandpackThresholdMemberReflection(reflection as ReflectionLike);
}

export function shouldRenderOwnPage(reflection: Reflection, router: OwnPagePolicyRouter): boolean {
	if (isDirectMemberPageReflection(reflection)) {
		return true;
	}

	if (shouldSuppressDefaultDirectMemberPagePolicy() && isDirectManagedMemberReflection(reflection)) {
		return false;
	}

	const kindName = router.kindsToString.get(reflection.kind);
	return kindName !== undefined && [...ALWAYS_OWN_PAGE_KIND_NAMES, ...router.membersWithOwnFile].includes(kindName);
}
