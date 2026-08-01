import type { defineConfig, UserWorkspaceConfig } from 'vitest/config';
import type { PluginOption } from 'vite';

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
