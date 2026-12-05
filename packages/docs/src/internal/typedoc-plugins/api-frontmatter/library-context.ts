import type { ProjectReflection } from 'typedoc';

import { TEXTMODE_ECOSYSTEM_NAME, TEXTMODE_PACKAGE_PREFIX, UNKNOWN_LIBRARY_NAME } from './constants.js';

export interface LibraryContext {
	name: string;
	description: string;
	ecosystem: string;
}

export function getEcosystemName(packageName: string): string {
	return packageName.startsWith(TEXTMODE_PACKAGE_PREFIX) ? TEXTMODE_ECOSYSTEM_NAME : packageName;
}

export function extractLibraryContext(project: ProjectReflection, packageDescription?: string): LibraryContext {
	const name = project.packageName ?? project.name ?? UNKNOWN_LIBRARY_NAME;
	const description = packageDescription || `API reference for ${name}`;
	const ecosystem = getEcosystemName(name);

	return { name, description, ecosystem };
}
