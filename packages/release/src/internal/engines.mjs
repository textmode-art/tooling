import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);

function resolvePackageRoot(packageName) {
	let directory = path.dirname(fileURLToPath(import.meta.url));
	while (true) {
		const candidate = path.join(directory, 'node_modules', ...packageName.split('/'));
		if (fs.existsSync(path.join(candidate, 'package.json'))) {
			return candidate;
		}
		const parent = path.dirname(directory);
		if (parent === directory) {
			break;
		}
		directory = parent;
	}
	throw new Error(`Cannot resolve ${packageName}.`);
}

function resolveEngineBinary(packageName, binName) {
	let manifestPath;
	try {
		manifestPath = require.resolve(`${packageName}/package.json`);
	} catch {
		manifestPath = path.join(resolvePackageRoot(packageName), 'package.json');
	}
	const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
	const bin = typeof manifest.bin === 'string' ? manifest.bin : manifest.bin[binName];
	if (typeof bin !== 'string') {
		throw new Error(`Cannot resolve ${packageName} binary ${binName}.`);
	}
	return path.resolve(path.dirname(manifestPath), bin);
}

export function resolveEngine(packageName, binName) {
	return resolveEngineBinary(packageName, binName);
}

export function runEngine(packageName, binName, args, { cwd = process.cwd() } = {}) {
	const bin = resolveEngineBinary(packageName, binName);
	const result = spawnSync(process.execPath, [bin, ...args], {
		cwd,
		stdio: 'inherit',
	});
	if (result.error) {
		console.error(`Unable to run ${packageName}: ${result.error.message}`);
		return 2;
	}
	return result.status ?? 1;
}
