import {
	commitlintConfig,
	createReleaseConfig,
	githubAssetsFromPackageJson,
	lintStagedConfig,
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

const config: ReleaseConfig = createReleaseConfig({ githubAssets: assets });

void config;
void commitlintConfig;
void lintStagedConfig;
