import { defineTextmodeLibrary, type TextmodeLibraryOptions } from '@textmode/vite-config';
import type { Plugin } from 'vite';

const plugin: Plugin = {
	name: 'type-consumer',
};

const options: TextmodeLibraryOptions = {
	globalName: 'TextmodeFixture',
	plugins: [plugin],
	root: process.cwd(),
};

const config = defineTextmodeLibrary(options);

config.build?.lib;
