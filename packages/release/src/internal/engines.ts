import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);

function resolvePackageRoot(packageName: string): string {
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

function resolveEngineBinary(packageName: string, binName: string): string {
	let manifestPath: string;
	try {
		manifestPath = require.resolve(`${packageName}/package.json`);
	} catch {
		manifestPath = path.join(resolvePackageRoot(packageName), 'package.json');
	}
	const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
		bin?: string | Record<string, string>;
	};
	const bin = typeof manifest.bin === 'string' ? manifest.bin : manifest.bin?.[binName];
	if (typeof bin !== 'string') {
		throw new Error(`Cannot resolve ${packageName} binary ${binName}.`);
	}
	return path.resolve(path.dirname(manifestPath), bin);
}

/**
 * Resolve the executable entry script for an owned release or hook dependency.
 *
 * @param packageName - Dependency package name.
 * @param binName - Binary name declared in `package.json#bin`.
 * @returns Absolute path to the binary entry script.
 */
export function resolveEngine(packageName: string, binName: string): string {
	return resolveEngineBinary(packageName, binName);
}

/**
 * Execute an owned release or hook engine binary in a child Node.js process.
 *
 * @param packageName - Dependency package name.
 * @param binName - Binary name declared in `package.json#bin`.
 * @param args - Arguments forwarded to the binary.
 * @param options - Execution options.
 * @param options.cwd - Working directory for the child process.
 * @returns Process exit code (`0` on success, `1` on engine failure, `2` on launch failure).
 */
export function runEngine(
	packageName: string,
	binName: string,
	args: string[],
	options: { cwd?: string } = {}
): number {
	const cwd = options.cwd ?? process.cwd();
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
