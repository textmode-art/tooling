import type { Plugin } from 'vite';

export interface TextmodeGlslOptions {
	shaderRoots: readonly string[];
	includeRoots?: readonly string[];
	publicSymbols?: readonly string[];
	hostIdentifiers?: {
		sourceRoots: readonly string[];
	};
}

export declare function textmodeGlsl(options: TextmodeGlslOptions): Plugin;
