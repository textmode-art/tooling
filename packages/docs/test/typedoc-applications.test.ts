import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import type { MemberPageKind } from '../src/internal/reflection-kinds.js';
import { buildDocs, createDocsApplication, type DocsApplicationConfig } from '../src/internal/typedoc-runner.js';

const temporaryDirectories: string[] = [];

function createProject(packageName: string, memberPageKinds: MemberPageKind[]): DocsApplicationConfig {
	const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-docs-application-'));
	temporaryDirectories.push(projectRoot);
	const sourceRoot = path.join(projectRoot, 'src');
	const outputDir = path.join(projectRoot, 'api');
	fs.mkdirSync(sourceRoot);
	fs.writeFileSync(
		path.join(projectRoot, 'tsconfig.json'),
		JSON.stringify({
			compilerOptions: {
				target: 'ES2022',
				module: 'ESNext',
				moduleResolution: 'Bundler',
				strict: true,
				rootDir: 'src',
			},
			include: ['src'],
		})
	);
	fs.writeFileSync(
		path.join(sourceRoot, 'index.ts'),
		`/** A greeter. */
export class Greeter {
	/** The current name. */
	name = 'Ada';

	/** Return a greeting. */
	greet(): string {
		return \`Hello, \${this.name}!\`;
	}
}
`
	);

	return {
		projectRoot,
		entryPoints: [path.join(sourceRoot, 'index.ts')],
		tsconfig: path.join(projectRoot, 'tsconfig.json'),
		outputDir,
		packageName,
		packageDescription: `${packageName} description`,
		apiBaseUrl: `https://code.textmode.art/api/${packageName}`,
		memberPageKinds,
		stripApiSelfLinks: 'full',
		typedoc: {},
	};
}

afterEach(() => {
	for (const directory of temporaryDirectories.splice(0)) {
		fs.rmSync(directory, { recursive: true, force: true });
	}
});

describe('TypeDoc application isolation', () => {
	it('uses the shared sort policy and lets a project override it', async () => {
		const defaultApplication = await createDocsApplication(createProject('shared-sort.js', []));
		expect(defaultApplication.options.getValue('sort')).toEqual([
			'kind',
			'instance-first',
			'alphabetical-ignoring-documents',
		]);

		const overrideApplication = await createDocsApplication({
			...createProject('custom-sort.js', []),
			typedoc: { sort: ['source-order'] },
		});
		expect(overrideApplication.options.getValue('sort')).toEqual(['source-order']);
	});

	it('defaults frontmatter editLink to false and lets a project enable it', async () => {
		const defaultApplication = await createDocsApplication(createProject('default-edit-link.js', []));
		expect(defaultApplication.options.getValue('frontmatterGlobals')).toEqual({
			layout: 'doc',
			editLink: false,
		});

		const enabledApplication = await createDocsApplication({
			...createProject('enabled-edit-link.js', []),
			editLink: true,
		});
		expect(enabledApplication.options.getValue('frontmatterGlobals')).toEqual({
			layout: 'doc',
			editLink: true,
		});
	});

	it('builds differently configured applications sequentially without leaking router state', async () => {
		const memberPages = createProject('member-pages.js', ['method']);
		const inlineMembers = createProject('inline-members.js', []);

		expect((await buildDocs(memberPages)).ok).toBe(true);
		expect(fs.existsSync(path.join(memberPages.outputDir, 'classes', 'Greeter', 'methods', 'greet.md'))).toBe(true);
		expect(fs.readFileSync(path.join(memberPages.outputDir, 'index.md'), 'utf8')).toContain(
			'description: member-pages.js description'
		);

		expect((await buildDocs(inlineMembers)).ok).toBe(true);
		expect(fs.existsSync(path.join(inlineMembers.outputDir, 'classes', 'Greeter', 'methods', 'greet.md'))).toBe(
			false
		);
		expect(fs.readFileSync(path.join(inlineMembers.outputDir, 'classes', 'Greeter.md'), 'utf8')).toContain('greet');
		expect(fs.readFileSync(path.join(inlineMembers.outputDir, 'index.md'), 'utf8')).toContain(
			'description: inline-members.js description'
		);
	}, 20_000);

	it('owns compiler scope for a documentation facade outside the source root', async () => {
		const config = createProject('facade.js', []);
		const authoredConfig = JSON.parse(fs.readFileSync(config.tsconfig, 'utf8'));
		authoredConfig.compilerOptions.types = ['ambient-used-by-authoring-tools'];
		fs.writeFileSync(config.tsconfig, JSON.stringify(authoredConfig));
		const facadeRoot = path.join(config.projectRoot, 'typedoc-entrypoints');
		const facade = path.join(facadeRoot, 'facade.ts');
		fs.mkdirSync(facadeRoot);
		fs.writeFileSync(facade, "export { Greeter } from '../src/index';\n");
		config.entryPoints = [facade];

		const result = await buildDocs(config);
		expect(result.ok).toBe(true);
		expect(fs.existsSync(path.join(config.outputDir, 'classes', 'Greeter.md'))).toBe(true);
	}, 20_000);
});
