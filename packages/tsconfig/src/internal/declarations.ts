import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { sanitizeDeclarationDocTags } from './declaration-doc-tags.js';
import { normalizeDeclarationSpecifiers } from './declaration-specifiers.js';
import { requireProjectPath, type PackageManifest, type ResolvedTypeScriptProject } from './project.js';
import { runTypeScript } from './typescript-compiler.js';

function withTemporaryConfig<T>(config: Record<string, unknown>, callback: (configPath: string) => T): T {
	const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-types-'));
	const configPath = path.join(temporaryDirectory, 'tsconfig.json');
	try {
		fs.writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`);
		return callback(configPath);
	} finally {
		fs.rmSync(temporaryDirectory, { recursive: true, force: true });
	}
}

function createDeclarationConfig(project: ResolvedTypeScriptProject): Record<string, unknown> {
	return {
		extends: project.configPath,
		compilerOptions: {
			noEmit: false,
			declaration: true,
			declarationMap: false,
			emitDeclarationOnly: true,
			stripInternal: project.declarationOptions.stripInternal,
			// Declaration emission starts at src even when the authoring config includes tools and tests.
			rootDir: project.sourceDir,
			declarationDir: project.declarationDir,
			noEmitOnError: true,
			types: [],
		},
		include: [path.join(project.sourceDir, '**/*')],
		exclude: [
			path.join(project.sourceDir, '**/*.test.ts'),
			path.join(project.sourceDir, '**/*.test.tsx'),
			path.join(project.sourceDir, '**/*.spec.ts'),
			path.join(project.sourceDir, '**/*.spec.tsx'),
		],
	};
}

/**
 * Emit production `.d.ts` declarations to `dist/types`, strip TypeDoc category tags, and normalize relative module
 * specifiers for NodeNext consumers.
 *
 * Replaces the contents of the declaration output directory before running the compiler.
 *
 * @param project - Resolved project metadata.
 * @returns `true` when declarations emit, sanitize, and normalize without error.
 */
export function buildDeclarations(project: ResolvedTypeScriptProject): boolean {
	const config = createDeclarationConfig(project);
	fs.rmSync(project.declarationDir, { recursive: true, force: true });
	const result = withTemporaryConfig(config, (configPath) => runTypeScript(project, ['-p', configPath]));
	if (result.status === 0) {
		try {
			const sanitized = sanitizeDeclarationDocTags(project.declarationDir);
			if (sanitized.removedTags > 0) {
				console.log(`Stripped ${sanitized.removedTags} TypeDoc category tag(s) from declarations.`);
			}
		} catch (error) {
			console.error(
				`Could not sanitize TypeDoc category tags: ${error instanceof Error ? error.message : String(error)}`
			);
			return false;
		}
		try {
			const normalized = normalizeDeclarationSpecifiers(project.declarationDir);
			if (normalized.rewrittenSpecifiers > 0) {
				console.log(
					`Normalized ${normalized.rewrittenSpecifiers} relative declaration specifier(s) for NodeNext compatibility.`
				);
			}
		} catch (error) {
			console.error(
				`Could not normalize declaration specifiers: ${error instanceof Error ? error.message : String(error)}`
			);
			return false;
		}
		console.log(`Declarations written to ${path.relative(project.root, project.declarationDir)}.`);
		return true;
	}
	return false;
}

function getExportSpecifiers(manifest: PackageManifest): string[] {
	if (!manifest.exports || typeof manifest.exports !== 'object') return [manifest.name];
	return Object.keys(manifest.exports)
		.filter((key) => (key === '.' || key.startsWith('./')) && !key.endsWith('.json'))
		.map((key) => (key === '.' ? manifest.name : `${manifest.name}/${key.slice(2)}`));
}

function linkPackageForVerification(project: ResolvedTypeScriptProject, consumerRoot: string): void {
	const packagePath = path.join(consumerRoot, 'node_modules', ...project.manifest.name.split('/'));
	fs.mkdirSync(path.dirname(packagePath), { recursive: true });
	fs.symlinkSync(project.root, packagePath, 'dir');
}

/**
 * Check package declarations from a temporary consumer using bundler and NodeNext resolution.
 *
 * JSON config exports are outside the declaration check.
 *
 * @param project - Resolved project metadata.
 * @returns `true` when declarations resolve under both bundler and NodeNext resolution modes.
 */
export function verifyDeclarations(project: ResolvedTypeScriptProject): boolean {
	requireProjectPath(project.declarationDir, 'built declaration directory');
	const specifiers = getExportSpecifiers(project.manifest);
	const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-types-consumer-'));
	try {
		linkPackageForVerification(project, temporaryDirectory);
		const imports = specifiers.map((specifier) => `import '${specifier}';`).join('\n');
		fs.writeFileSync(path.join(temporaryDirectory, 'consumer.ts'), `${imports}\n`);
		// Consumers can resolve the same package exports differently in a bundler and in Node.
		const profiles: Array<{ name: string; module: string; moduleResolution: string }> = [
			{ name: 'bundler', module: 'ESNext', moduleResolution: 'bundler' },
			{ name: 'NodeNext', module: 'NodeNext', moduleResolution: 'NodeNext' },
		];
		for (const profile of profiles) {
			const configPath = path.join(temporaryDirectory, `tsconfig.${profile.name}.json`);
			fs.writeFileSync(
				configPath,
				`${JSON.stringify(
					{
						compilerOptions: {
							target: 'ES2022',
							module: profile.module,
							lib: ['ES2022', 'DOM', 'DOM.Iterable'],
							moduleResolution: profile.moduleResolution,
							preserveSymlinks: true,
							strict: true,
							noEmit: true,
							types: [],
							skipLibCheck: false,
						},
						files: ['consumer.ts'],
					},
					null,
					2
				)}\n`
			);
			const consumerProject = {
				root: temporaryDirectory,
				manifestPath: project.manifestPath,
			};
			const result = runTypeScript(consumerProject, ['-p', configPath]);
			if (result.status !== 0) {
				console.error(`Declaration verification failed under moduleResolution=${profile.moduleResolution}.`);
				return false;
			}
		}
		console.log(`Published declarations resolve for ${specifiers.length} export(s).`);
		return true;
	} finally {
		fs.rmSync(temporaryDirectory, { recursive: true, force: true });
	}
}
