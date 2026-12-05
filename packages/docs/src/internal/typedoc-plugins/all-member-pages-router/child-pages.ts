import { Reflection, Slugger, type PageDefinition, type PageKind, type ReflectionKind } from 'typedoc';

import { isDirectMemberPageReflection, shouldRenderOwnPage } from './member-reflections.js';

export interface ChildPageRouter {
	extension: string;
	fullUrls: Map<Reflection, string>;
	sluggerConfiguration: ConstructorParameters<typeof Slugger>[0];
	sluggers: Map<Reflection, Slugger>;
	getFileName(idealName: string): string;
	getIdealBaseName(reflection: Reflection): string;
	getPageKind(reflection: Reflection): PageKind | undefined;
	shouldWritePage(reflection: Reflection): boolean;
	buildAnchors(reflection: Reflection, parent?: Reflection): void;
	membersWithOwnFile: string[];
	kindsToString: Map<ReflectionKind, string>;
}

export function buildMemberRouterChildPages(
	router: ChildPageRouter,
	reflection: Reflection,
	outPages: PageDefinition[]
): void {
	const kind = router.getPageKind(reflection);
	if (!kind) {
		router.buildAnchors(reflection, reflection.parent);
		return;
	}

	const shouldWritePage = isDirectMemberPageReflection(reflection) || router.shouldWritePage(reflection);
	const idealName = router.getIdealBaseName(reflection);
	const actualName = shouldWritePage ? router.getFileName(idealName) : `${idealName}${router.extension}`;
	router.fullUrls.set(reflection, actualName);

	if (shouldRenderOwnPage(reflection, router)) {
		if (shouldWritePage) {
			router.sluggers.set(reflection, new Slugger(router.sluggerConfiguration));
			outPages.push({
				kind,
				model: reflection,
				url: actualName,
			});
		}
	} else {
		router.buildAnchors(reflection, reflection.parent);
	}

	if (reflection instanceof Reflection) {
		reflection.traverse((child) => {
			buildMemberRouterChildPages(router, child, outPages);
			return true;
		});
	}
}
