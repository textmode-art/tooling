import {
	commitlintConfig,
	createReleaseConfig,
	githubAssetsFromPackageJson,
	lintStagedConfig,
	type GitHubReleaseMode,
	type ReleaseConfig,
} from '@textmode/release';

const assets = githubAssetsFromPackageJson({
	exports: {
		'.': {
			import: './dist/example.esm.js',
			require: './dist/example.umd.js',
		},
	},
});

const draftConfig: ReleaseConfig = createReleaseConfig({ githubAssets: assets, githubRelease: 'draft' });
const directConfig: ReleaseConfig = createReleaseConfig({ githubAssets: assets, githubRelease: 'direct' });
const mode: GitHubReleaseMode = 'draft';

void draftConfig;
void directConfig;
void mode;
void commitlintConfig;
void lintStagedConfig;
