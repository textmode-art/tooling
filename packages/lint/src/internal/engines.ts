import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);

export type LintEngineName = 'eslint' | 'prettier' | 'markdownlint-cli2';

const ENGINE_BIN_NAME: Record<LintEngineName, string> = {
	eslint: 'eslint',
	prettier: 'prettier',
	'markdownlint-cli2': 'markdownlint-cli2',
};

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
 * Resolve the executable entry file for an owned linting or formatting engine.
 *
 * @param name - Engine package name.
 * @returns Absolute path to the engine CLI entry script.
 */
export function resolveEngine(name: LintEngineName): string {
	return resolveEngineBinary(name, ENGINE_BIN_NAME[name]);
}

/**
 * Execute an owned linting or formatting engine in a child Node.js process.
 *
 * @param name - Engine package name.
 * @param args - Arguments forwarded to the engine CLI.
 * @param options - Execution options.
 * @param options.cwd - Working directory for the child process.
 * @returns Process exit code (`0` on success, `1` on lint error, `2` on launch failure).
 */
export function runEngine(
	name: LintEngineName,
	args: string[],
	{ cwd = process.cwd() }: { cwd?: string } = {}
): number {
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
