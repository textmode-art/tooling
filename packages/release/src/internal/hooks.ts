import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const MANAGED_MARKER = '# textmode-tooling managed hook';

const PRE_PUSH_BODY = `branch="$(git rev-parse --abbrev-ref HEAD)"

if [ "$branch" = "dev" ] || [ "$branch" = "beta" ] || [ "$branch" = "main" ]; then
  echo "Direct pushes to '$branch' are not allowed. Open a pull request to dev, then promote dev -> beta -> main."
  exit 1
fi
`;

function runGit(args: string[], cwd: string): SpawnSyncReturns<string> {
	return spawnSync('git', args, {
		cwd,
		encoding: 'utf8',
	});
}

function removeLegacyHuskyHookPath(cwd: string): boolean {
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

function resolveSharedGitHooksDirectory(cwd: string): string | undefined {
	// Linked worktrees share hooks through Git's common directory.
	const result = runGit(['rev-parse', '--git-common-dir'], cwd);
	if (result.status !== 0) {
		return undefined;
	}
	return path.resolve(cwd, result.stdout.trim(), 'hooks');
}

function writeManagedHook(hooksDir: string, hookName: string, source: string): void {
	const targetPath = path.join(hooksDir, hookName);
	if (fs.existsSync(targetPath) && !fs.readFileSync(targetPath, 'utf8').includes(MANAGED_MARKER)) {
		console.warn(`Skipping existing unmanaged Git hook: ${targetPath}`);
		return;
	}

	fs.writeFileSync(targetPath, `#!/bin/sh\n${MANAGED_MARKER}\n${source}`);
	fs.chmodSync(targetPath, 0o755);
	console.log(`Installed Git hook: ${hookName}`);
}

/**
 * Install portable managed Git hooks (`commit-msg`, `pre-commit`, and `pre-push`) in a Git repository.
 *
 * @param options - Working directory options.
 * @param options.cwd - Git repository directory.
 * @returns `true` when hooks were installed or intentionally skipped outside Git; `false` when blocked by an external `core.hooksPath`.
 */
export function installGitHooks(options: { cwd?: string } = {}): boolean {
	const cwd = options.cwd ?? process.cwd();
	if (!removeLegacyHuskyHookPath(cwd)) {
		return false;
	}

	const hooksDir = resolveSharedGitHooksDirectory(cwd);
	if (!hooksDir) {
		console.log('Skipping Git hook installation outside a Git worktree.');
		return true;
	}

	fs.mkdirSync(hooksDir, { recursive: true });

	const hookPrologue = 'PATH="./node_modules/.bin:$PATH"\nexport PATH';

	writeManagedHook(hooksDir, 'commit-msg', `${hookPrologue}\nexec textmode-release hook commit-msg "$1"\n`);
	writeManagedHook(hooksDir, 'pre-commit', `${hookPrologue}\nexec textmode-release hook pre-commit\n`);
	writeManagedHook(hooksDir, 'pre-push', `${hookPrologue}\n${PRE_PUSH_BODY}`);
	return true;
}
