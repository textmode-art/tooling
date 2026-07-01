import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const packageRoot = path.resolve('packages');
const before = process.env.GITHUB_EVENT_BEFORE || 'HEAD~1';
const changed = execFileSync('git', ['diff', '--name-only', `${before}...HEAD`], { encoding: 'utf8' })
	.split('\n')
	.filter(Boolean);

const changedPackages = new Set();

for (const file of changed) {
	const match = file.match(/^packages\/([^/]+)\//);
	if (match) {
		changedPackages.add(match[1]);
	}
}

for (const packageDir of changedPackages) {
	const cwd = path.join(packageRoot, packageDir);
	if (!fs.existsSync(path.join(cwd, 'package.json'))) {
		continue;
	}

	const packageJson = JSON.parse(fs.readFileSync(path.join(cwd, 'package.json'), 'utf8'));
	const tagName = packageJson.name.replace('@textmode/', '');
	execFileSync('npx', ['semantic-release', '--tag-format', `${tagName}-v\${version}`], {
		cwd,
		stdio: 'inherit',
	});
}
