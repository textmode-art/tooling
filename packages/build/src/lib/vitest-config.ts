import path from 'node:path';

import type { PluginOption } from 'vite';
import { defineConfig, defineProject, type UserWorkspaceConfig } from 'vitest/config';

/**
 * Vitest workspace project entry accepted by {@link defineTextmodeProject}.
 */
export interface TextmodeWorkspaceProject extends UserWorkspaceConfig {
	/** Inherit root configuration when `true` or from a specified config file path. */
	extends?: boolean | string;
}

/**
 * Configuration options accepted by {@link defineTextmodeProject}.
 */
export interface TextmodeProjectOptions {
	/** Path aliases merged on top of the default `@ -> src` alias. */
	alias?: Record<string, string>;
	/** Vitest coverage configuration object. */
	coverage?: Record<string, unknown>;
	/** Vite plugins passed to the test runner. */
	plugins?: PluginOption[];
	/** Vitest workspace projects. */
	projects?: TextmodeWorkspaceProject[];
	/** Setup files executed before each test suite. */
	setupFiles?: string[];
}

/**
 * Create the shared Vitest configuration for a `textmode.js` project.
 *
 * @param options - Optional alias, coverage, plugin, workspace project, and setup file overrides.
 * @returns Vitest configuration object.
 * @example
 * ```ts
 * import { defineTextmodeProject } from '@textmode/build';
 *
 * export default defineTextmodeProject({
 * 	projects: [{ test: { name: 'unit', include: ['tests/unit/**\/*.test.ts'] } }],
 * });
 * ```
 */
export function defineTextmodeProject(options: TextmodeProjectOptions = {}): ReturnType<typeof defineConfig> {
	const { alias = {}, coverage, plugins = [], projects = [], setupFiles = [] } = options;
	const sharedTestConfig = {
		environment: 'jsdom' as const,
		globals: true,
		...(setupFiles.length > 0 ? { setupFiles } : {}),
	};

	return defineConfig({
		root: process.cwd(),
		plugins,
		test: {
			...sharedTestConfig,
			...(coverage ? { coverage: coverage as never } : {}),
			projects: projects.map((project) => ({
				...(project.extends !== undefined ? { extends: project.extends } : {}),
				...defineProject({
					test: {
						...sharedTestConfig,
						...project.test,
					},
				}),
			})),
		},
		resolve: {
			alias: {
				'@': path.resolve(process.cwd(), 'src'),
				...alias,
			},
		},
	});
}
