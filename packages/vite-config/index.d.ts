import type { PluginOption, UserConfig } from 'vite';

export interface TextmodeLibraryOptions {
	globalName: string;
	plugins?: PluginOption[];
	root?: string;
}

export declare function defineTextmodeLibrary(options: TextmodeLibraryOptions): UserConfig;
