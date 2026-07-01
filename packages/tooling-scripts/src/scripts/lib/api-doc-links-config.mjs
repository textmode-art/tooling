import path from 'node:path';
import { pathToFileURL } from 'node:url';

async function loadConsumerConfig() {
	const configPath = path.resolve(process.cwd(), 'textmode.tooling.config.mjs');

	try {
		const configModule = await import(pathToFileURL(configPath).href);
		return configModule.default ?? configModule.config;
	} catch (error) {
		if (error?.code === 'ERR_MODULE_NOT_FOUND' || error?.code === 'ENOENT') {
			throw new Error(`Missing textmode tooling config at ${configPath}.`);
		}
		throw error;
	}
}

const config = await loadConsumerConfig();

export const API_BASE_URL = config.API_BASE_URL;
export const API_DOCS_DIR = config.API_DOCS_DIR;
export const CHECK_EXAMPLE_GALLERY_SOURCE_BASE = config.CHECK_EXAMPLE_GALLERY_SOURCE_BASE;
export const CHECK_EXAMPLE_SKETCHES = config.CHECK_EXAMPLE_SKETCHES;
export const DOCSTRING_TARGET_KINDS = config.DOCSTRING_TARGET_KINDS;
export const DOCSTRING_TARGET_KINDS_WITH_ACCESSORS = config.DOCSTRING_TARGET_KINDS_WITH_ACCESSORS;
export const ENTRY_POINT = config.ENTRY_POINT;
export const ENTRY_POINTS = config.ENTRY_POINTS;
export const EXAMPLE_TARGET_KINDS = config.EXAMPLE_TARGET_KINDS;
export const EXAMPLE_TARGET_KINDS_WITH_ACCESSORS = config.EXAMPLE_TARGET_KINDS_WITH_ACCESSORS;
export const PACKAGE_LABEL = config.PACKAGE_LABEL;
export const SOURCE_ROOTS = config.SOURCE_ROOTS;
export const TARGET_KINDS = config.TARGET_KINDS;
