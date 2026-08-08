import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { resolveEngine } from './engines.mjs';

const MANAGED_MARKER = '# textmode-tooling managed hook';
const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function runGit(args, cwd) {
	return spawnSync('git', args, {
		cwd,
		encoding: 'utf8',
	});
}

function removeLegacyHuskyHookPath(cwd) {
	const configuredHookPath = runGit(['config', '--local', '--get', 'core.hooksPath'], cwd);
	if (configuredHookPath.status !== 0) {
		return true;
	}

	const hookPath = configuredHookPath.stdout.trim().replace(/\\/g, '/');
	if (!hookPath.endsWith('/.husky/_') && hookPath !== '.husky/_') {
		console.warn(`Skipping Git hook installation because core.hooksPath is managed externally: ${hookPath}`);
		return false;
	}

	const unsetResult = runGit(['config', '--local', '--unset-all', 'core.hooksPath'], cwd);
	if (unsetResult.status !== 0) {
		throw new Error('Unable to remove the legacy Husky core.hooksPath setting.');
	}

	console.log('Removed legacy Husky core.hooksPath setting.');
	return true;
}

function gitHooksDir(cwd) {
	const result = runGit(['rev-parse', '--git-common-dir'], cwd);

	if (result.status !== 0) {
		return undefined;
	}

	return path.resolve(cwd, result.stdout.trim(), 'hooks');
}

function writeHook(hooksDir, hookName, source) {
	const targetPath = path.join(hooksDir, hookName);
	if (fs.existsSync(targetPath) && !fs.readFileSync(targetPath, 'utf8').includes(MANAGED_MARKER)) {
		console.warn(`Skipping existing unmanaged Git hook: ${targetPath}`);
		return;
	}

	fs.writeFileSync(targetPath, `#!/bin/sh\n${MANAGED_MARKER}\n${source}`);
	fs.chmodSync(targetPath, 0o755);
	console.log(`Installed Git hook: ${hookName}`);
}

export function installGitHooks({ cwd = process.cwd() } = {}) {
	if (!removeLegacyHuskyHookPath(cwd)) {
		return;
	}

	const hooksDir = gitHooksDir(cwd);
	if (!hooksDir) {
		console.log('Skipping Git hook installation outside a Git worktree.');
		return;
	}

	fs.mkdirSync(hooksDir, { recursive: true });

	const nodeBinDir = path.dirname(process.execPath);
	const hookPrologue = `PATH="${nodeBinDir}:./node_modules/.bin:$PATH"\nexport PATH`;

	const commitlintBin = resolveEngine('@commitlint/cli', 'commitlint');
	const lintStagedBin = resolveEngine('lint-staged', 'lint-staged');
	const commitlintConfig = path.join(packageRoot, 'commitlint.config.cjs');
	const lintStagedConfig = path.join(packageRoot, 'lint-staged.config.cjs');

	writeHook(
		hooksDir,
		'commit-msg',
		`${hookPrologue}\nnode "${commitlintBin}" --config "${commitlintConfig}" --edit "$1"`
	);
	writeHook(hooksDir, 'pre-commit', `${hookPrologue}\nnode "${lintStagedBin}" --config "${lintStagedConfig}"`);
	writeHook(
		hooksDir,
		'pre-push',
		`${hookPrologue}\n${fs.readFileSync(path.join(packageRoot, 'src/husky/pre-push'), 'utf8')}`
	);
}
