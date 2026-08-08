import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const packageRoot = process.cwd();
const packageJson = JSON.parse(fs.readFileSync(path.join(packageRoot, 'package.json'), 'utf8'));
const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-release-pack-'));
const consumerRoot = path.join(temporaryRoot, 'consumer');
const npmCache = path.join(temporaryRoot, 'npm-cache');
const require = createRequire(import.meta.url);

function npmEnvironment() {
	const environment = Object.fromEntries(
		Object.entries(process.env).filter(([name]) => !/^(?:npm|pnpm)_/iu.test(name))
	);
	environment.npm_config_cache = npmCache;
	return environment;
}

function pack(packagePath) {
	return JSON.parse(
		execFileSync('npm', ['pack', packagePath, '--json', '--ignore-scripts', '--pack-destination', temporaryRoot], {
			cwd: packageRoot,
			encoding: 'utf8',
			env: npmEnvironment(),
		})
	)[0];
}

try {
	fs.mkdirSync(consumerRoot);
	const releaseTarball = path.join(temporaryRoot, pack(packageRoot).filename);
	fs.writeFileSync(
		path.join(consumerRoot, 'package.json'),
		JSON.stringify({
			name: 'textmode-release-pack-consumer',
			private: true,
			type: 'module',
			devDependencies: {
				'@textmode/release': `file:${releaseTarball}`,
			},
		})
	);
	execFileSync('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund'], {
		cwd: consumerRoot,
		stdio: 'pipe',
		env: npmEnvironment(),
	});
	execFileSync(
		process.execPath,
		[
			'--input-type=module',
			'--eval',
			'import * as release from "@textmode/release"; if (typeof release.createReleaseConfig !== "function" || typeof release.githubAssetsFromPackageJson !== "function" || typeof release.commitlintConfig !== "object" || typeof release.lintStagedConfig !== "object") process.exitCode = 1;',
		],
		{
			cwd: consumerRoot,
			stdio: 'pipe',
		}
	);
	const version = execFileSync(path.join(consumerRoot, 'node_modules/.bin/textmode-release'), ['--version'], {
		cwd: consumerRoot,
		encoding: 'utf8',
	}).trim();
	if (version !== packageJson.version) {
		throw new Error(`Installed textmode-release reported unexpected version ${version}.`);
	}

	execFileSync('git', ['init'], { cwd: consumerRoot });
	execFileSync(path.join(consumerRoot, 'node_modules/.bin/textmode-release'), ['hooks'], {
		cwd: consumerRoot,
		stdio: 'pipe',
	});
	for (const hook of ['commit-msg', 'pre-commit', 'pre-push']) {
		const hookPath = path.join(consumerRoot, '.git', 'hooks', hook);
		if (!fs.existsSync(hookPath)) {
			throw new Error(`textmode-release hooks did not install ${hook}.`);
		}
		const content = fs.readFileSync(hookPath, 'utf8');
		if (!content.includes('# textmode-tooling managed hook')) {
			throw new Error(`Installed ${hook} hook is missing the managed marker.`);
		}
	}
	console.log('Packed @textmode/release installed, imported, and installed hooks in a clean npm consumer.');
} finally {
	fs.rmSync(temporaryRoot, { recursive: true, force: true });
}
