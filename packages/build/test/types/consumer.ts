import {
	defineTextmodeLibrary,
	defineTextmodeProject,
	textmodeGlsl,
	type TextmodeGlslOptions,
	type TextmodeLibraryOptions,
	type TextmodeProjectOptions,
} from '@textmode/build';
import type { Plugin } from 'vite';

const plugin: Plugin = {
	name: 'type-consumer',
};

const libraryOptions: TextmodeLibraryOptions = {
	globalName: 'TextmodeFixture',
	glsl: {
		shaderRoots: ['src/assets/shaders'],
	},
	plugins: [plugin],
	root: process.cwd(),
};

void defineTextmodeLibrary(libraryOptions).build?.lib;

const projectOptions: TextmodeProjectOptions = {
	projects: [
		{
			extends: true,
			test: {
				name: 'unit',
				include: ['tests/**/*.test.ts'],
			},
		},
	],
};

defineTextmodeProject(projectOptions);

const glslOptions = {
	shaderRoots: ['src/assets/shaders'],
	includeRoots: ['src/assets/shaders'],
} satisfies TextmodeGlslOptions;

textmodeGlsl(glslOptions);
textmodeGlsl();
