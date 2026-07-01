#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const packageDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const sourceDir = path.join(packageDir, 'src/husky');
const targetDir = path.resolve(process.cwd(), '.husky');

fs.mkdirSync(targetDir, { recursive: true });

for (const hookName of fs.readdirSync(sourceDir)) {
	const sourcePath = path.join(sourceDir, hookName);
	const targetPath = path.join(targetDir, hookName);

	if (!fs.statSync(sourcePath).isFile()) {
		continue;
	}

	fs.copyFileSync(sourcePath, targetPath);
	fs.chmodSync(targetPath, 0o755);
}
