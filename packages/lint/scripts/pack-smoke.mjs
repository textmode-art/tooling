import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const packageRoot = process.cwd();
const packageJson = JSON.parse(fs.readFileSync(path.join(packageRoot, 'package.json'), 'utf8'));
const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-lint-pack-'));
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
	const lintTarball = path.join(temporaryRoot, pack(packageRoot).filename);
	fs.writeFileSync(
		path.join(consumerRoot, 'package.json'),
		JSON.stringify({
			name: 'textmode-lint-pack-consumer',
			private: true,
			type: 'module',
			devDependencies: {
				'@textmode/lint': `file:${lintTarball}`,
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
			'import config from "@textmode/lint"; if (!Array.isArray(config) || config.length === 0) process.exitCode = 1;',
		],
		{
			cwd: consumerRoot,
			stdio: 'pipe',
		}
	);
	const version = execFileSync(path.join(consumerRoot, 'node_modules/.bin/textmode-lint'), ['--version'], {
		cwd: consumerRoot,
		encoding: 'utf8',
	}).trim();
	if (version !== packageJson.version) {
		throw new Error(`Installed textmode-lint reported unexpected version ${version}.`);
	}

	fs.writeFileSync(path.join(consumerRoot, 'index.ts'), 'export const value:number=1;\n');
	execFileSync(path.join(consumerRoot, 'node_modules/.bin/textmode-lint'), ['format'], {
		cwd: consumerRoot,
		stdio: 'pipe',
	});
	const formatted = fs.readFileSync(path.join(consumerRoot, 'index.ts'), 'utf8');
	if (!formatted.includes('export const value: number = 1;')) {
		throw new Error('textmode-lint format did not apply the shared Prettier configuration.');
	}
	console.log('Packed @textmode/lint installed and executed in a clean npm consumer.');
} finally {
	fs.rmSync(temporaryRoot, { recursive: true, force: true });
}
