import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { ReflectionKind } from 'typedoc';

type Helper = (...args: any[]) => any;

let readMarkdownRoutes: Helper;
let routeForReflection: Helper;
let getApiLinkTargets: Helper;
let getInvalidApiLinkTargets: Helper;
let isIncludedReflection: Helper;
let getLineStartOffsets: Helper;
let findJsdocBeforeLine: Helper;
let upsertSeeLine: Helper;
let getManifestExamples: Helper;
let validateExamplesManifest: Helper;
let checkSketch: Helper;

beforeAll(async () => {
	const apiDocRoutesModulePath = '../../src/internal/lib/api-doc-routes.mjs';
	const apiDocChecksModulePath = '../../src/internal/lib/api-doc-checks.mjs';
	const reflectionPolicyModulePath = '../../src/internal/lib/reflection-policy.mjs';
	const jsdocCommentsModulePath = '../../src/internal/lib/jsdoc-comments.mjs';
	const exampleChecksModulePath = '../../src/internal/lib/example-checks.mjs';

	({ readMarkdownRoutes, routeForReflection } = await import(apiDocRoutesModulePath));
	({ getApiLinkTargets, getInvalidApiLinkTargets } = await import(apiDocChecksModulePath));
	({ isIncludedReflection } = await import(reflectionPolicyModulePath));
	({ getLineStartOffsets, findJsdocBeforeLine, upsertSeeLine } = await import(jsdocCommentsModulePath));
	({ getManifestExamples, validateExamplesManifest, checkSketch } = await import(exampleChecksModulePath));
});

function fakeComment(targets: string[] = []) {
	return {
		getTags(tag: string) {
			if (tag !== '@see') {
				return [];
			}

			return targets.map((target) => ({
				content: [{ kind: 'inline-tag', tag: '@link', target }],
			}));
		},
	};
}

function withEmptySourceDir<T>(run: (sourceDir: string) => T): T {
	const root = mkdtempSync(join(tmpdir(), 'textmode-manifest-'));
	const sourceDir = join(root, 'src');

	try {
		mkdirSync(sourceDir);
		return run(sourceDir);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
}

function fakeReflection({
	kind,
	name,
	parent,
	privateMember = false,
}: {
	kind: ReflectionKind;
	name: string;
	parent?: any;
	privateMember?: boolean;
}) {
	return {
		kind,
		name,
		parent,
		flags: {
			isPrivate: privateMember,
			isProtected: false,
			isInherited: false,
		},
		kindOf(targetKinds: number) {
			return Boolean(kind & targetKinds);
		},
		isProject() {
			return false;
		},
	};
}

describe('documentation route helpers', () => {
	it('discovers markdown routes and normalizes index pages', () => {
		const root = mkdtempSync(join(tmpdir(), 'textmode-routes-'));

		try {
			mkdirSync(join(root, 'classes', 'Textmode'), { recursive: true });
			writeFileSync(join(root, 'index.md'), '# API\n');
			writeFileSync(join(root, 'classes', 'Textmode', 'index.md'), '# Textmode\n');
			writeFileSync(join(root, 'classes', 'Textmode', 'methods.md'), '# Methods\n');

			expect([...readMarkdownRoutes(root)].sort()).toEqual([
				'classes/Textmode',
				'classes/Textmode/methods',
				'index',
			]);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	it('routes member reflections to member pages when they exist and anchors otherwise', () => {
		const project = { isProject: () => true };
		const owner = fakeReflection({ kind: ReflectionKind.Class, name: 'TextmodeLayer', parent: project });
		const method = fakeReflection({ kind: ReflectionKind.Method, name: 'draw', parent: owner });
		const fallbackMethod = fakeReflection({ kind: ReflectionKind.Method, name: 'clear all', parent: owner });
		const routes = new Set(['classes/TextmodeLayer', 'classes/TextmodeLayer/methods/draw']);

		expect(routeForReflection(method, routes)).toBe('classes/TextmodeLayer/methods/draw');
		expect(routeForReflection(fallbackMethod, routes)).toBe('classes/TextmodeLayer#clear-all');
	});
});

describe('documentation reflection policy', () => {
	it('filters private members and underscored API path segments', () => {
		const project = { isProject: () => true };
		const publicMember = fakeReflection({ kind: ReflectionKind.Function, name: 'create', parent: project });
		const privateMember = fakeReflection({
			kind: ReflectionKind.Function,
			name: 'secret',
			parent: project,
			privateMember: true,
		});
		const internalNamespace = fakeReflection({
			kind: ReflectionKind.Namespace,
			name: '_internal',
			parent: project,
		});
		const internalChild = fakeReflection({
			kind: ReflectionKind.Function,
			name: 'helper',
			parent: internalNamespace,
		});

		expect(isIncludedReflection(publicMember, ReflectionKind.Function)).toBe(true);
		expect(isIncludedReflection(privateMember, ReflectionKind.Function)).toBe(false);
		expect(isIncludedReflection(internalChild, ReflectionKind.Function)).toBe(false);
	});
});

describe('JSDoc link editing', () => {
	it('inserts hosted API links and is idempotent on a second pass', () => {
		const source = `/**
 * Draws the layer.
 */
export function draw() {}
`;
		const lineStarts = getLineStartOffsets(source);
		const comment = findJsdocBeforeLine(source, lineStarts, 4);
		const seeLine = '@see {@link https://code.textmode.art/api/textmode.js/functions/draw | draw API reference}';

		const updated = upsertSeeLine(source, comment, seeLine, 'https://code.textmode.art/api/textmode.js');
		const second = upsertSeeLine(
			updated,
			findJsdocBeforeLine(updated, getLineStartOffsets(updated), 6),
			seeLine,
			'https://code.textmode.art/api/textmode.js'
		);

		expect(updated).toContain(` * ${seeLine}`);
		expect(second).toBe(updated);
	});

	it('replaces stale hosted API links instead of duplicating them', () => {
		const source = `/**
 * Draws the layer.
 *
 * @see {@link https://code.textmode.art/api/textmode.js/functions/oldDraw | oldDraw API reference}
 */
export function draw() {}
`;
		const seeLine = '@see {@link https://code.textmode.art/api/textmode.js/functions/draw | draw API reference}';
		const updated = upsertSeeLine(
			source,
			findJsdocBeforeLine(source, getLineStartOffsets(source), 6),
			seeLine,
			'https://code.textmode.art/api/textmode.js'
		);

		expect(updated).toContain(` * ${seeLine}`);
		expect(updated).not.toContain('oldDraw');
	});
});

describe('API link checks', () => {
	it('extracts hosted API targets and detects missing markdown routes', () => {
		const apiBaseUrl = 'https://code.textmode.art/api/textmode.js';
		const comment = fakeComment([
			`${apiBaseUrl}/functions/create`,
			`${apiBaseUrl}/classes/TextmodeLayer#draw`,
			'https://example.com/elsewhere',
		]);
		const routes = new Set(['functions/create']);

		expect(getApiLinkTargets(comment, apiBaseUrl)).toEqual([
			`${apiBaseUrl}/functions/create`,
			`${apiBaseUrl}/classes/TextmodeLayer#draw`,
		]);
		expect(getInvalidApiLinkTargets(comment, routes, apiBaseUrl)).toEqual([
			`${apiBaseUrl}/classes/TextmodeLayer#draw`,
		]);
	});
});

describe('example checks', () => {
	it('reports invalid manifest shape without touching the filesystem', () => {
		const root = mkdtempSync(join(tmpdir(), 'textmode-manifest-'));
		const sourceDir = join(root, 'src');

		try {
			mkdirSync(sourceDir);

			expect(
				validateExamplesManifest({ version: 2, description: '', groups: [] }, { sourceDir, projectRoot: root })
			).toEqual([
				'Manifest `version` must be `1`.',
				'Manifest `description` must be a non-empty string.',
				'Manifest must include at least one example.',
			]);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	it('flattens subgroups into flat examples via getManifestExamples', () => {
		const manifest = {
			version: 1,
			description: 'A test manifest',
			groups: [
				{
					name: 'Group',
					description: 'A test group',
					subgroups: [
						{
							name: 'SubA',
							examples: [{ title: 'Group.a', sourceFile: 'examples/Group/a/sketch.js' }],
						},
						{
							name: 'SubB',
							examples: [{ title: 'Group.b', sourceFile: 'examples/Group/b/sketch.js' }],
						},
					],
				},
			],
		};

		const result = getManifestExamples(manifest);
		expect(result).toHaveLength(2);
		expect(result[0]).toMatchObject({ title: 'Group.a', subgroupName: 'SubA' });
		expect(result[1]).toMatchObject({ title: 'Group.b', subgroupName: 'SubB' });
	});

	it('flattens flat examples without subgroupName via getManifestExamples', () => {
		const manifest = {
			version: 1,
			description: 'A test manifest',
			groups: [
				{
					name: 'Group',
					description: 'A test group',
					examples: [{ title: 'Group.a', sourceFile: 'examples/Group/a/sketch.js' }],
				},
			],
		};

		const result = getManifestExamples(manifest);
		expect(result).toHaveLength(1);
		expect(result[0]).toMatchObject({ title: 'Group.a' });
		expect(result[0].subgroupName).toBeUndefined();
	});

	it('rejects groups with both examples and subgroups', () => {
		const manifest = {
			version: 1,
			description: 'Dual structure test',
			groups: [
				{
					name: 'Bad',
					description: 'Has both',
					examples: [{ title: 'Bad.a', sourceFile: 'examples/Bad/a/sketch.js' }],
					subgroups: [{ name: 'Sg', examples: [{ title: 'Bad.b', sourceFile: 'examples/Bad/b/sketch.js' }] }],
				},
			],
		};

		const result = withEmptySourceDir((sourceDir) =>
			validateExamplesManifest(manifest, { sourceDir, projectRoot: resolve(sourceDir, '..') })
		);
		expect(result).toEqual(
			expect.arrayContaining([
				'Manifest group "Bad" must not have both `examples` and `subgroups`. Use one or the other.',
			])
		);
	});

	it('rejects groups with neither examples nor subgroups', () => {
		const manifest = {
			version: 1,
			description: 'Empty test',
			groups: [{ name: 'Empty', description: 'No content' }],
		};

		const result = withEmptySourceDir((sourceDir) =>
			validateExamplesManifest(manifest, { sourceDir, projectRoot: resolve(sourceDir, '..') })
		);
		expect(result).toEqual(
			expect.arrayContaining([
				'Manifest group "Empty" must have either an `examples` array or a `subgroups` array.',
			])
		);
	});

	it('rejects unknown subgroup keys', () => {
		const manifest = {
			version: 1,
			description: 'Unknown key test',
			groups: [
				{
					name: 'G',
					description: 'G',
					subgroups: [{ name: 'Sg', label: 'oops', examples: [] }],
				},
			],
		};

		const result = withEmptySourceDir((sourceDir) =>
			validateExamplesManifest(manifest, { sourceDir, projectRoot: resolve(sourceDir, '..') })
		);
		expect(result).toEqual(
			expect.arrayContaining(['Manifest subgroup "Sg" in group "G" contains unknown key: label'])
		);
	});

	it('validates sketch conventions from a fixture file', () => {
		const root = mkdtempSync(join(tmpdir(), 'textmode-sketch-'));
		const sketch = resolve(root, 'sketch.js');

		try {
			writeFileSync(
				sketch,
				`/**
 * @title Fixture
 */
const t = textmode.create({ width: window.innerWidth, height: window.innerHeight, fontSize: 16 });

function windowResized() {
\tt.resizeCanvas(window.innerWidth, window.innerHeight);
}

t.layers.add('label');
const x = -Math.floor(t.grid.cols / 2);
const y = -Math.floor(t.grid.rows / 2);
t.drawText('Fixture', x, y);
`
			);

			expect(checkSketch(sketch)).toEqual({ skipped: false, issues: [] });
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});
});
