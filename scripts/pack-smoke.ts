import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

const workspaceRoot = process.cwd();
const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-tooling-pack-smoke-'));
const npmCache = path.join(temporaryRoot, 'npm-cache');
const require = createRequire(import.meta.url);

function npmEnvironment(): NodeJS.ProcessEnv {
	const environment = Object.fromEntries(
		Object.entries(process.env).filter(([name]) => !/^(?:npm|pnpm)_/iu.test(name))
	);
	environment.npm_config_cache = npmCache;
	return environment;
}

function packWorkspacePackage(packageDir: string): { filename: string; tarball: string; version: string } {
	const manifest = JSON.parse(fs.readFileSync(path.join(packageDir, 'package.json'), 'utf8')) as {
		name: string;
		version: string;
	};
	const packDir = fs.mkdtempSync(path.join(temporaryRoot, 'pack-'));
	execFileSync('pnpm', ['pack', '--pack-destination', packDir], {
		cwd: packageDir,
		stdio: 'pipe',
	});
	const filename = fs.readdirSync(packDir).find((entry) => entry.endsWith('.tgz'));
	if (!filename) {
		throw new Error(`pnpm pack did not produce a tarball for ${manifest.name}.`);
	}
	return {
		filename,
		tarball: path.join(packDir, filename),
		version: manifest.version,
	};
}

function createConsumer(
	name: string,
	devDependencies: Record<string, string>,
	overrides?: Record<string, string>
): string {
	const consumerRoot = path.join(temporaryRoot, name);
	fs.mkdirSync(consumerRoot, { recursive: true });
	fs.writeFileSync(
		path.join(consumerRoot, 'package.json'),
		JSON.stringify(
			{
				name: `smoke-${name}`,
				private: true,
				type: 'module',
				devDependencies,
				...(overrides ? { overrides } : {}),
			},
			null,
			2
		)
	);
	execFileSync('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund'], {
		cwd: consumerRoot,
		stdio: 'pipe',
		env: npmEnvironment(),
	});
	return consumerRoot;
}

function runConsumerBin(consumer: string, bin: string, ...args: string[]): string {
	return execFileSync(path.join(consumer, 'node_modules', '.bin', bin), args, {
		cwd: consumer,
		encoding: 'utf8',
	});
}

try {
	const tsconfigPkg = packWorkspacePackage(path.join(workspaceRoot, 'packages/tsconfig'));
	const lintPkg = packWorkspacePackage(path.join(workspaceRoot, 'packages/lint'));
	const buildPkg = packWorkspacePackage(path.join(workspaceRoot, 'packages/build'));
	const releasePkg = packWorkspacePackage(path.join(workspaceRoot, 'packages/release'));
	const docsPkg = packWorkspacePackage(path.join(workspaceRoot, 'packages/docs'));

	const typescriptRoot = path.dirname(require.resolve('typescript/package.json'));
	const typescriptTarball = path.join(
		temporaryRoot,
		(
			JSON.parse(
				execFileSync(
					'npm',
					['pack', typescriptRoot, '--json', '--ignore-scripts', '--pack-destination', temporaryRoot],
					{
						cwd: workspaceRoot,
						encoding: 'utf8',
						env: npmEnvironment(),
					}
				)
			)[0] as { filename: string }
		).filename
	);

	// 1. @textmode/tsconfig
	{
		const consumer = createConsumer('tsconfig', {
			'@textmode/tsconfig': `file:${tsconfigPkg.tarball}`,
			typescript: `file:${typescriptTarball}`,
		});
		const version = runConsumerBin(consumer, 'textmode-types', '--version').trim();
		if (version !== tsconfigPkg.version) throw new Error(`@textmode/tsconfig unexpected version ${version}`);
		console.log('✓ pack-smoke @textmode/tsconfig');
	}

	// 2. @textmode/lint
	{
		const consumer = createConsumer('lint', { '@textmode/lint': `file:${lintPkg.tarball}` });
		execFileSync(
			process.execPath,
			[
				'--input-type=module',
				'--eval',
				'import config from "@textmode/lint"; import nodeConfig from "@textmode/lint/node"; if (!Array.isArray(config) || !Array.isArray(nodeConfig)) process.exitCode = 1;',
			],
			{ cwd: consumer, stdio: 'pipe' }
		);
		const version = runConsumerBin(consumer, 'textmode-lint', '--version').trim();
		if (version !== lintPkg.version) throw new Error(`@textmode/lint unexpected version ${version}`);
		fs.mkdirSync(path.join(consumer, 'src'));
		fs.writeFileSync(path.join(consumer, 'src', 'index.ts'), 'export const value = 1;\n');
		fs.writeFileSync(path.join(consumer, 'README.md'), '# Smoke test\n');
		runConsumerBin(consumer, 'textmode-lint', 'format:check', 'README.md');
		runConsumerBin(consumer, 'textmode-lint', 'lint', 'src/index.ts');
		runConsumerBin(consumer, 'textmode-lint', 'lint:markdown', 'README.md');
		console.log('✓ pack-smoke @textmode/lint');
	}

	// 3. @textmode/build
	{
		const consumer = createConsumer('build', { '@textmode/build': `file:${buildPkg.tarball}` });
		execFileSync(
			process.execPath,
			[
				'--input-type=module',
				'--eval',
				'import * as build from "@textmode/build"; if (typeof build.defineTextmodeLibrary !== "function" || typeof build.defineTextmodeProject !== "function" || typeof build.textmodeGlsl !== "function") process.exitCode = 1;',
			],
			{ cwd: consumer, stdio: 'pipe' }
		);
		const version = runConsumerBin(consumer, 'textmode-build', '--version').trim();
		if (version !== buildPkg.version) throw new Error(`@textmode/build unexpected version ${version}`);
		runConsumerBin(consumer, 'textmode-build', 'dev', '--help');
		runConsumerBin(consumer, 'textmode-build', 'test:watch', '--help');
		console.log('✓ pack-smoke @textmode/build');
	}

	// 4. @textmode/release (uses local packed @textmode/lint override!)
	{
		const consumer = createConsumer(
			'release',
			{
				'@textmode/release': `file:${releasePkg.tarball}`,
				'@textmode/lint': `file:${lintPkg.tarball}`,
			},
			{
				'@textmode/lint': `file:${lintPkg.tarball}`,
			}
		);
		execFileSync(
			process.execPath,
			[
				'--input-type=module',
				'--eval',
				'import * as release from "@textmode/release"; if (typeof release.createReleaseConfig !== "function" || typeof release.githubAssetsFromPackageJson !== "function") process.exitCode = 1;',
			],
			{ cwd: consumer, stdio: 'pipe' }
		);
		const version = runConsumerBin(consumer, 'textmode-release', '--version').trim();
		if (version !== releasePkg.version) throw new Error(`@textmode/release unexpected version ${version}`);
		execFileSync('git', ['init'], { cwd: consumer });
		runConsumerBin(consumer, 'textmode-release', 'hooks');
		runConsumerBin(consumer, 'textmode-release', 'release', '--help');
		runConsumerBin(consumer, 'textmode-release', 'hook', 'pre-commit', '--help');
		fs.writeFileSync(path.join(consumer, 'COMMIT_EDITMSG'), 'test: run packed commitlint\n');
		runConsumerBin(consumer, 'textmode-release', 'hook', 'commit-msg', 'COMMIT_EDITMSG');
		fs.writeFileSync(path.join(consumer, 'README.md'), '# Smoke test\n');
		runConsumerBin(consumer, 'textmode-release', 'format-staged', 'README.md');
		console.log('✓ pack-smoke @textmode/release');
	}

	// 5. @textmode/docs
	{
		const consumer = createConsumer('docs', {
			'@textmode/docs': `file:${docsPkg.tarball}`,
			typescript: `file:${typescriptTarball}`,
		});
		execFileSync(
			process.execPath,
			[
				'--input-type=module',
				'--eval',
				'import * as docs from "@textmode/docs"; if (!["defineDocs", "analyzeExampleSource", "displayedRowLength", "validateExamplesManifest", "reconcileDates"].every((name) => typeof docs[name] === "function")) process.exitCode = 1;',
			],
			{ cwd: consumer, stdio: 'pipe' }
		);
		const version = runConsumerBin(consumer, 'textmode-docs', '--version').trim();
		if (version !== docsPkg.version) throw new Error(`@textmode/docs unexpected version ${version}`);
		console.log('✓ pack-smoke @textmode/docs');
	}
} finally {
	fs.rmSync(temporaryRoot, { recursive: true, force: true });
}
