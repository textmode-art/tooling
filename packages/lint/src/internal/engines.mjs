import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);

const ENGINE_BIN_NAME = {
	eslint: 'eslint',
	prettier: 'prettier',
	'markdownlint-cli2': 'markdownlint-cli2',
};

function resolveEngineBinary(packageName, binName) {
	let manifestPath;
	try {
		manifestPath = require.resolve(`${packageName}/package.json`);
	} catch {
		manifestPath = path.join(path.dirname(require.resolve(packageName)), 'package.json');
	}
	const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
	const bin = typeof manifest.bin === 'string' ? manifest.bin : manifest.bin[binName];
	if (typeof bin !== 'string') {
		throw new Error(`Cannot resolve ${packageName} binary ${binName}.`);
	}
	return path.resolve(path.dirname(manifestPath), bin);
}

export function resolveEngine(name) {
	return resolveEngineBinary(name, ENGINE_BIN_NAME[name]);
}

export function runEngine(name, args, { cwd = process.cwd() } = {}) {
	const bin = resolveEngine(name);
	const result = spawnSync(process.execPath, [bin, ...args], {
		cwd,
		stdio: 'inherit',
	});
	if (result.error) {
		console.error(`Unable to run ${name}: ${result.error.message}`);
		return 2;
	}
	return result.status ?? 1;
}
