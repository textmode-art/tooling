import type { Plugin, PluginOption, UserConfig } from 'vite';
import type { defineConfig, UserWorkspaceConfig } from 'vitest/config';

export interface TextmodeLibraryOptions {
	globalName: string;
	plugins?: PluginOption[];
	root?: string;
}

export declare function defineTextmodeLibrary(options: TextmodeLibraryOptions): UserConfig;

export interface TextmodeGlslOptions {
	shaderRoots: readonly string[];
	includeRoots?: readonly string[];
	publicSymbols?: readonly string[];
	hostIdentifiers?: {
		sourceRoots: readonly string[];
	};
}

export declare function textmodeGlsl(options: TextmodeGlslOptions): Plugin;

export interface TextmodeWorkspaceProject extends UserWorkspaceConfig {
	extends?: boolean | string;
}

export interface TextmodeProjectOptions {
	alias?: Record<string, string>;
	coverage?: Record<string, unknown>;
	plugins?: PluginOption[];
	projects?: TextmodeWorkspaceProject[];
	setupFiles?: string[];
}

export declare function defineTextmodeProject(options?: TextmodeProjectOptions): ReturnType<typeof defineConfig>;
