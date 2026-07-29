import { textmodeGlsl, type TextmodeGlslOptions } from '@textmode/vite-plugin-glsl';

const options = {
	shaderRoots: ['src/assets/shaders'],
	includeRoots: ['src/assets/shaders'],
	publicSymbols: ['v_uv', 'fragColor'],
	hostIdentifiers: {
		sourceRoots: ['src'],
	},
} satisfies TextmodeGlslOptions;

const plugin = textmodeGlsl(options);
void plugin;
