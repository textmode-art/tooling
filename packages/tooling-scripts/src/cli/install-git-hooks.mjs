#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const MANAGED_MARKER = '# textmode-tooling managed hook';
const packageDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const sourceDir = path.join(packageDir, 'src/husky');

function runGit(args) {
	return spawnSync('git', args, {
		cwd: process.cwd(),
		encoding: 'utf8',
	});
}

function removeLegacyHuskyHookPath() {
	const configuredHookPath = runGit(['config', '--local', '--get', 'core.hooksPath']);
	if (configuredHookPath.status !== 0) {
		return true;
	}

	const hookPath = configuredHookPath.stdout.trim().replace(/\\/g, '/');
	if (!hookPath.endsWith('/.husky/_') && hookPath !== '.husky/_') {
		console.warn(`Skipping Git hook installation because core.hooksPath is managed externally: ${hookPath}`);
		return false;
	}

	const unsetResult = runGit(['config', '--local', '--unset-all', 'core.hooksPath']);
	if (unsetResult.status !== 0) {
		throw new Error('Unable to remove the legacy Husky core.hooksPath setting.');
	}

	console.log('Removed legacy Husky core.hooksPath setting.');
	return true;
}

function gitHooksDir() {
	const result = runGit(['rev-parse', '--git-common-dir']);

	if (result.status !== 0) {
		return undefined;
	}

	return path.resolve(process.cwd(), result.stdout.trim(), 'hooks');
}

if (!removeLegacyHuskyHookPath()) {
	process.exit(0);
}

const hooksDir = gitHooksDir();
if (!hooksDir) {
	console.log('Skipping Git hook installation outside a Git worktree.');
	process.exit(0);
}

fs.mkdirSync(hooksDir, { recursive: true });

const nodeBinDir = path.dirname(process.execPath);
const hookPrologue = `PATH="${nodeBinDir}:./node_modules/.bin:$PATH"\nexport PATH`;

for (const hookName of fs.readdirSync(sourceDir)) {
	const sourcePath = path.join(sourceDir, hookName);
	if (!fs.statSync(sourcePath).isFile()) {
		continue;
	}

	const targetPath = path.join(hooksDir, hookName);
	if (fs.existsSync(targetPath) && !fs.readFileSync(targetPath, 'utf8').startsWith(MANAGED_MARKER)) {
		console.warn(`Skipping existing unmanaged Git hook: ${targetPath}`);
		continue;
	}

	const source = fs.readFileSync(sourcePath, 'utf8');
	fs.writeFileSync(targetPath, `#!/bin/sh\n${MANAGED_MARKER}\n${hookPrologue}\n${source}`);
	fs.chmodSync(targetPath, 0o755);
	console.log(`Installed Git hook: ${hookName}`);
}
