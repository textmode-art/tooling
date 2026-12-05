import fs from 'node:fs';
import path from 'node:path';

const workspaceRoot = process.cwd();
const packagesDir = path.join(workspaceRoot, 'packages');

for (const entry of fs.readdirSync(packagesDir, { withFileTypes: true })) {
	if (!entry.isDirectory()) continue;
	const packageDir = path.join(packagesDir, entry.name);
	const manifestPath = path.join(packageDir, 'package.json');
	if (!fs.existsSync(manifestPath)) continue;

	const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
		bin?: string | Record<string, string>;
	};
	const bins =
		typeof manifest.bin === 'string'
			? [manifest.bin]
			: manifest.bin && typeof manifest.bin === 'object'
				? Object.values(manifest.bin)
				: [];

	for (const relativeBin of bins) {
		const binPath = path.resolve(packageDir, relativeBin);
		if (fs.existsSync(binPath)) {
			fs.chmodSync(binPath, 0o755);
		}
	}
}
