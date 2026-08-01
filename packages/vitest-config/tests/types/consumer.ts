import { defineTextmodeProject, type TextmodeProjectOptions } from '@textmode/vitest-config';

const options: TextmodeProjectOptions = {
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

const config = defineTextmodeProject(options);

void config;
