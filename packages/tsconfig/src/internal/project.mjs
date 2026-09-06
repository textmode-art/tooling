import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { STRIPPED_DECLARATION_DOC_TAGS, sanitizeDeclarationDocTags } from './declaration-doc-tags.mjs';

const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.mts', '.cts']);
const DISCOVERED_DIRECTORIES = ['src', 'tests', 'typedoc-entrypoints', 'vite-plugins'];
const ROOT_CONFIG_PATTERN = /^(?:vite|vitest)\.config\.(?:ts|mts|cts)$/;

export class ProjectError extends Error {}

function readJson(filePath, label) {
	try {
		return JSON.parse(fs.readFileSync(filePath, 'utf8'));
	} catch (error) {
		throw new ProjectError(`Could not read ${label} at ${filePath}.`, { cause: error });
	}
}

function requireFile(filePath, label) {
	if (!fs.existsSync(filePath)) {
		throw new ProjectError(`Missing ${label}: ${filePath}`);
	}
}

export function resolveProject({ cwd = process.cwd(), project = 'tsconfig.json' } = {}) {
	const root = path.resolve(cwd);
	const manifestPath = path.join(root, 'package.json');
	const configPath = path.resolve(root, project);
	requireFile(manifestPath, 'package.json');
	requireFile(configPath, 'TypeScript config');
	const manifest = readJson(manifestPath, 'package.json');
	if (typeof manifest.name !== 'string' || manifest.name.length === 0) {
		throw new ProjectError(`package.json#name must be a non-empty string in ${manifestPath}.`);
	}
	const textmodeTypes = manifest.textmodeTypes ?? {};
	if (typeof textmodeTypes !== 'object' || Array.isArray(textmodeTypes)) {
		throw new ProjectError(`package.json#textmodeTypes must be an object in ${manifestPath}.`);
	}
	if (textmodeTypes.stripInternal !== undefined && typeof textmodeTypes.stripInternal !== 'boolean') {
		throw new ProjectError(`package.json#textmodeTypes.stripInternal must be a boolean in ${manifestPath}.`);
	}
	const sourceDir = path.join(root, 'src');
	requireFile(sourceDir, 'source directory');
	return {
		root,
		manifest,
		manifestPath,
		configPath,
		sourceDir,
		declarationDir: path.join(root, 'dist', 'types'),
		declarationOptions: {
			stripInternal: textmodeTypes.stripInternal ?? false,
		},
	};
}

function resolveTypeScript(project) {
	try {
		const require = createRequire(project.manifestPath);
		return require.resolve('typescript/bin/tsc');
	} catch (error) {
		throw new ProjectError(`Could not resolve TypeScript from ${project.root}.`, { cause: error });
	}
}

function runTypeScript(project, args, { capture = false } = {}) {
	const result = spawnSync(process.execPath, [resolveTypeScript(project), ...args], {
		cwd: project.root,
		encoding: 'utf8',
		stdio: capture ? 'pipe' : 'inherit',
	});
	if (result.error) {
		throw new ProjectError(`Could not start TypeScript: ${result.error.message}`, { cause: result.error });
	}
	return result;
}

function visitTypeScriptFiles(directory, output) {
	if (!fs.existsSync(directory)) return;
	for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
		if (entry.isSymbolicLink()) continue;
		const filePath = path.join(directory, entry.name);
		if (entry.isDirectory()) {
			visitTypeScriptFiles(filePath, output);
		} else if (SOURCE_EXTENSIONS.has(path.extname(entry.name))) {
			output.add(path.resolve(filePath));
		}
	}
}

export function discoverAuthoredFiles(project) {
	const files = new Set();
	for (const directory of DISCOVERED_DIRECTORIES) {
		visitTypeScriptFiles(path.join(project.root, directory), files);
	}
	for (const entry of fs.readdirSync(project.root, { withFileTypes: true })) {
		if (entry.isFile() && ROOT_CONFIG_PATTERN.test(entry.name)) {
			files.add(path.join(project.root, entry.name));
		}
	}
	return files;
}

export function readEffectiveConfig(project) {
	const result = runTypeScript(project, ['--showConfig', '-p', project.configPath], { capture: true });
	if (result.status !== 0) {
		throw new ProjectError(
			result.stderr.trim() || result.stdout.trim() || 'TypeScript could not resolve the config.'
		);
	}
	try {
		return JSON.parse(result.stdout);
	} catch (error) {
		throw new ProjectError('TypeScript returned invalid JSON from --showConfig.', { cause: error });
	}
}

export function findUnclaimedFiles(project, effectiveConfig = readEffectiveConfig(project)) {
	const claimed = new Set((effectiveConfig.files ?? []).map((file) => path.resolve(project.root, file)));
	return [...discoverAuthoredFiles(project)].filter((file) => !claimed.has(file)).sort();
}

export function checkProject(project) {
	const effectiveConfig = readEffectiveConfig(project);
	const unclaimed = findUnclaimedFiles(project, effectiveConfig);
	if (unclaimed.length > 0) {
		console.error('TypeScript config does not claim every authored TypeScript file:');
		for (const file of unclaimed) {
			console.error(`- ${path.relative(project.root, file)}`);
		}
		return false;
	}
	const result = runTypeScript(project, ['--noEmit', '-p', project.configPath]);
	if (result.status === 0) {
		console.log(`TypeScript check passed (${effectiveConfig.files.length} files).`);
		return true;
	}
	return false;
}

function withTemporaryConfig(config, callback) {
	const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-types-'));
	const configPath = path.join(temporaryDirectory, 'tsconfig.json');
	try {
		fs.writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`);
		return callback(configPath);
	} finally {
		fs.rmSync(temporaryDirectory, { recursive: true, force: true });
	}
}

function declarationConfig(project) {
	return {
		extends: project.configPath,
		compilerOptions: {
			noEmit: false,
			declaration: true,
			declarationMap: false,
			emitDeclarationOnly: true,
			stripInternal: project.declarationOptions.stripInternal,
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

export function buildDeclarations(project) {
	const config = declarationConfig(project);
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
		console.log(`Declarations written to ${path.relative(project.root, project.declarationDir)}.`);
		return true;
	}
	return false;
}

function exportedSpecifiers(manifest) {
	if (!manifest.exports || typeof manifest.exports !== 'object') return [manifest.name];
	return Object.keys(manifest.exports)
		.filter((key) => key === '.' || key.startsWith('./'))
		.map((key) => (key === '.' ? manifest.name : `${manifest.name}/${key.slice(2)}`));
}

function linkPackage(project, consumerRoot) {
	const packagePath = path.join(consumerRoot, 'node_modules', ...project.manifest.name.split('/'));
	fs.mkdirSync(path.dirname(packagePath), { recursive: true });
	fs.symlinkSync(project.root, packagePath, 'dir');
}

export function verifyDeclarations(project) {
	requireFile(project.declarationDir, 'built declaration directory');
	const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-types-consumer-'));
	try {
		linkPackage(project, temporaryDirectory);
		const imports = exportedSpecifiers(project.manifest)
			.map((specifier) => `import '${specifier}';`)
			.join('\n');
		fs.writeFileSync(path.join(temporaryDirectory, 'consumer.ts'), `${imports}\n`);
		fs.writeFileSync(
			path.join(temporaryDirectory, 'tsconfig.json'),
			`${JSON.stringify(
				{
					compilerOptions: {
						target: 'ES2022',
						module: 'ESNext',
						lib: ['ES2022', 'DOM', 'DOM.Iterable'],
						moduleResolution: 'bundler',
						// Keep dependency resolution anchored to the isolated consumer, not the symlink target.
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
			...project,
			root: temporaryDirectory,
			manifestPath: project.manifestPath,
			configPath: path.join(temporaryDirectory, 'tsconfig.json'),
		};
		const result = runTypeScript(consumerProject, ['-p', consumerProject.configPath]);
		if (result.status === 0) {
			console.log(`Published declarations resolve for ${exportedSpecifiers(project.manifest).length} export(s).`);
			return true;
		}
		return false;
	} finally {
		fs.rmSync(temporaryDirectory, { recursive: true, force: true });
	}
}

export function describeProject(project) {
	const effectiveConfig = readEffectiveConfig(project);
	return {
		projectRoot: project.root,
		packageName: project.manifest.name,
		config: path.relative(project.root, project.configPath),
		files: effectiveConfig.files.map((file) => path.relative(project.root, path.resolve(project.root, file))),
		unclaimedFiles: findUnclaimedFiles(project, effectiveConfig).map((file) => path.relative(project.root, file)),
		compilerOptions: effectiveConfig.compilerOptions,
		declarations: {
			sourceDir: path.relative(project.root, project.sourceDir),
			declarationDir: path.relative(project.root, project.declarationDir),
			excludedTests: true,
			declarationMap: false,
			strippedDocTags: STRIPPED_DECLARATION_DOC_TAGS,
			stripInternal: project.declarationOptions.stripInternal,
			types: [],
		},
	};
}
