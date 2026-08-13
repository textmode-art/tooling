export interface ReleaseBranch {
	name: string;
	prerelease?: boolean | string;
	channel?: string;
	range?: string;
}

export interface ReleaseConfig {
	branches: (string | ReleaseBranch)[];
	tagFormat: string;
	plugins: unknown[];
	dryRun: boolean;
	ci: boolean;
}

export type GitHubReleaseMode = 'draft' | 'direct';

export interface ReleaseConfigOptions {
	githubAssets?: string[];
	githubRelease?: GitHubReleaseMode;
}

export declare function githubAssetsFromPackageJson(packageJson: { exports?: unknown }): string[];

export declare function createReleaseConfig(options?: ReleaseConfigOptions): ReleaseConfig;

export declare const releaseConfig: ReleaseConfig;

export declare const commitlintConfig: Record<string, unknown>;

export declare const lintStagedConfig: Record<string, unknown>;
