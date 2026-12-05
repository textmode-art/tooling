import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { findPackageJSON } from 'node:module';
import path from 'node:path';

export type LintEngineName = 'eslint' | 'prettier' | 'markdownlint-cli2';

/** Run the package-owned engine with the supplied arguments and working directory. */
export function runEngine(
	name: LintEngineName,
	args: string[],
	{ cwd = process.cwd() }: { cwd?: string } = {}
): number {
	const manifestPath = findPackageJSON(name, import.meta.url);
	if (!manifestPath) throw new Error(`Cannot resolve ${name}.`);

	const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
		bin?: string | Record<string, string>;
	};
	const bin = typeof manifest.bin === 'string' ? manifest.bin : manifest.bin?.[name];
	if (typeof bin !== 'string') throw new Error(`Cannot resolve ${name} binary ${name}.`);

	const entry = path.resolve(path.dirname(manifestPath), bin);
	const result = spawnSync(process.execPath, [entry, ...args], { cwd, stdio: 'inherit' });
	if (result.error) {
		console.error(`Unable to run ${name}: ${result.error.message}`);
		return 2;
	}
	return result.status ?? 1;
}
