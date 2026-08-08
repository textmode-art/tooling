// @ts-check

import { TEXTMODE_ECOSYSTEM_NAME, TEXTMODE_PACKAGE_PREFIX, UNKNOWN_LIBRARY_NAME } from './constants.js';

/**
 * Library context extracted from package.json and the TypeDoc project.
 *
 * @typedef {Object} LibraryContext
 * @property {string} name
 * @property {string} description
 * @property {string} ecosystem
 */

/**
 * Get the ecosystem name for a package.
 *
 * @param {string} packageName
 * @returns {string}
 */
export function getEcosystemName(packageName) {
	return packageName.startsWith(TEXTMODE_PACKAGE_PREFIX) ? TEXTMODE_ECOSYSTEM_NAME : packageName;
}

/**
 * Extract library context from TypeDoc project metadata and package.json.
 *
 * @param {import('typedoc').ProjectReflection} project
 * @param {string | undefined} packageDescription
 * @returns {LibraryContext}
 */
export function extractLibraryContext(project, packageDescription) {
	const name = project.packageName ?? project.name ?? UNKNOWN_LIBRARY_NAME;
	const description = packageDescription || `API reference for ${name}`;

	const ecosystem = getEcosystemName(name);

	return { name, description, ecosystem };
}
