import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const packageRoot = process.cwd();
const packageJson = JSON.parse(fs.readFileSync(path.join(packageRoot, 'package.json'), 'utf8'));
const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-docs-pack-'));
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
	const docsTarball = path.join(temporaryRoot, pack(packageRoot).filename);
	const typescriptRoot = path.dirname(require.resolve('typescript/package.json'));
	const typescriptTarball = path.join(temporaryRoot, pack(typescriptRoot).filename);
	fs.writeFileSync(
		path.join(consumerRoot, 'package.json'),
		JSON.stringify({
			name: 'textmode-docs-pack-consumer',
			private: true,
			type: 'module',
			devDependencies: {
				'@textmode/docs': `file:${docsTarball}`,
				typescript: `file:${typescriptTarball}`,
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
			'import * as docs from "@textmode/docs"; if (!["defineDocs", "analyzeExampleSource", "displayedRowLength", "validateExamplesManifest"].every((name) => typeof docs[name] === "function") || !docs.defineDocs({}) || docs.analyzeExampleSource("// sketch").lineCount !== 1) process.exitCode = 1;',
		],
		{
			cwd: consumerRoot,
			stdio: 'pipe',
		}
	);
	const version = execFileSync(path.join(consumerRoot, 'node_modules/.bin/textmode-docs'), ['--version'], {
		cwd: consumerRoot,
		encoding: 'utf8',
	}).trim();
	if (version !== packageJson.version) {
		throw new Error(`Installed textmode-docs reported unexpected version ${version}.`);
	}
	console.log('Packed @textmode/docs installed and executed in a clean npm consumer.');
} finally {
	fs.rmSync(temporaryRoot, { recursive: true, force: true });
}
