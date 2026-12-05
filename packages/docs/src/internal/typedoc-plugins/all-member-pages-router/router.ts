import { PageKind, type Application, type PageDefinition, type Reflection, type Router } from 'typedoc';
import { MemberRouter } from 'typedoc-plugin-markdown';

import { buildMemberRouterChildPages, type ChildPageRouter } from './child-pages.js';
import { configureMemberPages, ROUTER_NAME } from './constants.js';
import { getDirectMemberDirectory, getReflectionFileName as getMemberReflectionFileName } from './member-paths.js';
import { isDirectMemberPageReflection } from './member-reflections.js';
import { buildNamespacePath, isProjectNamespace } from './namespace-paths.js';

interface MemberRouterProtectedMethods {
	getPageKind(reflection: Reflection): PageKind | undefined;
	buildChildPages(reflection: Reflection, outPages: PageDefinition[]): void;
	getNamespaceDirectory(reflection: Reflection): string;
	getReflectionDirectory(reflection: Reflection): string;
	getReflectionFileName(reflection: Reflection): string;
}

const MemberRouterBase = MemberRouter as unknown as new (
	...args: ConstructorParameters<typeof MemberRouter>
) => Router & MemberRouterProtectedMethods;

const memberRouterProto = MemberRouter.prototype as unknown as MemberRouterProtectedMethods;

export class AllMemberPagesRouter extends MemberRouterBase {
	override getPageKind(reflection: Reflection): PageKind | undefined {
		if (isDirectMemberPageReflection(reflection)) {
			return PageKind.Reflection;
		}

		return memberRouterProto.getPageKind.call(this, reflection);
	}

	override buildChildPages(reflection: Reflection, outPages: PageDefinition[]): void {
		buildMemberRouterChildPages(this as unknown as ChildPageRouter, reflection, outPages);
	}

	override getNamespaceDirectory(reflection: Reflection): string {
		if (isProjectNamespace(reflection)) {
			return buildNamespacePath(this as unknown as Parameters<typeof buildNamespacePath>[0], reflection);
		}

		return memberRouterProto.getNamespaceDirectory.call(this, reflection);
	}

	override getReflectionDirectory(reflection: Reflection): string {
		if (isDirectMemberPageReflection(reflection)) {
			return getDirectMemberDirectory(
				this as unknown as Parameters<typeof getDirectMemberDirectory>[0],
				reflection
			);
		}

		return memberRouterProto.getReflectionDirectory.call(this, reflection);
	}

	override getReflectionFileName(reflection: Reflection): string {
		if (isDirectMemberPageReflection(reflection)) {
			return getMemberReflectionFileName(
				this as unknown as Parameters<typeof getMemberReflectionFileName>[0],
				reflection
			);
		}

		return memberRouterProto.getReflectionFileName.call(this, reflection);
	}
}

export function load(app: Application, options: { memberPageKinds?: readonly string[] } = {}): void {
	configureMemberPages(options.memberPageKinds ?? ['method', 'property', 'accessor']);

	app.renderer.defineRouter(ROUTER_NAME, AllMemberPagesRouter);
	app.logger.verbose('[typedoc] Registered all member pages router');
}
