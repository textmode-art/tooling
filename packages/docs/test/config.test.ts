import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { defineDocs } from '../src/index.js';
import {
	DEFAULT_API_LINK_KINDS,
	DEFAULT_DOCSTRING_KINDS,
	DEFAULT_EXAMPLE_KINDS,
	DEFAULT_MEMBER_PAGE_KINDS,
	DEFAULT_TYPEDOC_OPTIONS,
	formatResolvedConfig,
	resolveDocsConfig,
	validateDocsConfig,
} from '../src/internal/config.js';

const temporaryDirectories: string[] = [];
const defineDocsUrl = new URL('../dist/index.js', import.meta.url).href;

function createProject(packageJson: Record<string, unknown> = {}): string {
	const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-docs-config-'));
	temporaryDirectories.push(projectRoot);
	fs.writeFileSync(
		path.join(projectRoot, 'package.json'),
		JSON.stringify({
			name: 'example.textmode.js',
			description: 'Example documentation package',
			...packageJson,
		})
	);
	return projectRoot;
}

function writeConfig(projectRoot: string, source: string): void {
	fs.writeFileSync(
		path.join(projectRoot, 'textmode.docs.config.mjs'),
		`import { defineDocs } from ${JSON.stringify(defineDocsUrl)};\nexport default defineDocs(${source});\n`
	);
}

afterEach(() => {
	for (const directory of temporaryDirectories.splice(0)) {
		fs.rmSync(directory, { recursive: true, force: true });
	}
});

describe('documentation configuration', () => {
	it('accepts frozen config objects without mutating the input', () => {
		const frozen = Object.freeze({ examples: false as const });
		const marked = defineDocs(frozen);
		expect(marked).not.toBe(frozen);
		expect(marked.examples).toBe(false);
	});

	it('derives conventional defaults from package metadata', async () => {
		const projectRoot = createProject();
		const config = await resolveDocsConfig({ cwd: projectRoot });

		expect(formatResolvedConfig(config)).toMatchObject({
			configPath: null,
			packageName: 'example.textmode.js',
			packageDescription: 'Example documentation package',
			entryPoints: ['src/index.ts'],
			outputDir: 'api/example.textmode.js',
			apiBaseUrl: 'https://code.textmode.art/api/example.textmode.js',
			tsconfig: 'tsconfig.json',
			memberPageKinds: DEFAULT_MEMBER_PAGE_KINDS,
			checks: {
				apiLinks: DEFAULT_API_LINK_KINDS,
				docstrings: DEFAULT_DOCSTRING_KINDS,
				examples: DEFAULT_EXAMPLE_KINDS,
			},
			examples: {
				forbidGallerySourceBase: true,
			},
			typedoc: DEFAULT_TYPEDOC_OPTIONS,
			origins: {
				typedoc: 'default',
				checks: {
					apiLinks: 'default',
					docstrings: 'default',
					examples: 'default',
				},
			},
		});
		expect(config.checks.docstrings).toContain('property');
		expect(config.checks.examples).toContain('accessor');
	});

	it('applies project policy and command output precedence', async () => {
		const projectRoot = createProject();
		writeConfig(
			projectRoot,
			`{
				entryPoints: ['typedoc-entrypoints/public.ts'],
				memberPageKinds: [],
				stripApiSelfLinks: 'minimal',
				checks: { docstrings: ['function', 'accessor'] },
				examples: false,
				typedoc: { sort: ['alphabetical'] }
			}`
		);

		const config = await resolveDocsConfig({
			cwd: projectRoot,
			out: 'temporary/api',
		});
		expect(formatResolvedConfig(config)).toMatchObject({
			entryPoints: ['typedoc-entrypoints/public.ts'],
			linkEntryPoints: [
				{
					path: 'typedoc-entrypoints/public.ts',
					tsconfig: 'tsconfig.json',
					namespaceExportsOnly: false,
				},
			],
			sourceRoots: ['typedoc-entrypoints'],
			outputDir: 'temporary/api',
			memberPageKinds: [],
			stripApiSelfLinks: 'minimal',
			checks: {
				docstrings: ['function', 'accessor'],
			},
			examples: false,
			typedoc: { sort: ['alphabetical'] },
			origins: {
				outputDir: 'command:--out',
				entryPoints: 'textmode.docs.config.mjs',
			},
		});
	});

	it('rejects unknown config keys and centrally owned TypeDoc options', async () => {
		const unknownRoot = createProject();
		writeConfig(unknownRoot, `{ projectType: 'library' }`);
		await expect(resolveDocsConfig({ cwd: unknownRoot })).rejects.toThrow('unknown key');

		const protectedRoot = createProject();
		writeConfig(protectedRoot, `{ typedoc: { plugin: ['custom-plugin'] } }`);
		await expect(resolveDocsConfig({ cwd: protectedRoot })).rejects.toThrow(
			'typedoc.plugin is owned by @textmode/docs'
		);
	});

	it('rejects unsupported semantic reflection kinds', async () => {
		const projectRoot = createProject();
		writeConfig(projectRoot, `{ checks: { examples: ['function', 'constructor'] } }`);
		await expect(resolveDocsConfig({ cwd: projectRoot })).rejects.toThrow(
			'checks.examples contains unsupported value "constructor"'
		);
	});

	it('reports unknown keys first, then validates fields in policy order', () => {
		const invalid = { editLink: 'yes', entryPoints: [] };
		expect(() => validateDocsConfig({ ...invalid, unknown: true })).toThrow(
			'Documentation config contains unknown key: unknown'
		);
		expect(() => validateDocsConfig(invalid)).toThrow('entryPoints must be a non-empty array.');
	});
});
