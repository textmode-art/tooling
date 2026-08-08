import path from 'node:path';

import { defineConfig, defineProject } from 'vitest/config';

export function defineTextmodeProject({ alias = {}, coverage, plugins = [], projects = [], setupFiles = [] } = {}) {
	const sharedTestConfig = {
		environment: 'jsdom',
		globals: true,
		...(setupFiles.length > 0 ? { setupFiles } : {}),
	};

	return defineConfig({
		root: process.cwd(),
		plugins,
		test: {
			...sharedTestConfig,
			...(coverage ? { coverage } : {}),
			projects: projects.map((project) =>
				defineProject({
					extends: project.extends,
					test: {
						...sharedTestConfig,
						...project.test,
					},
				})
			),
		},
		resolve: {
			alias: {
				'@': path.resolve(process.cwd(), 'src'),
				...alias,
			},
		},
	});
}
