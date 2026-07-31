import { ReflectionKind } from 'typedoc';
import { beforeAll, describe, expect, it } from 'vitest';

type Helper = (...args: any[]) => any;

let buildNamespacePath: Helper;
let getDirectMemberDirectory: Helper;
let getMemberDirectoryName: Helper;
let getReflectionFileName: Helper;
let isDirectMemberPageReflection: Helper;
let isProjectNamespace: Helper;
let shouldRenderOwnPage: Helper;

function sandpackExample(title: string) {
	return {
		tag: '@example',
		content: [
			{
				text: `\`\`\`js\n// @title ${title}\ntextmode.create();\n\`\`\``,
			},
		],
	};
}

function ownerAboveSandpackThreshold(kind: ReflectionKind) {
	return {
		kind,
		children: Array.from({ length: 4 }, (_, index) => ({
			kind: ReflectionKind.Method,
			name: `method${index}`,
			comment: {
				blockTags: [sandpackExample(`method${index}`)],
			},
		})),
	};
}

beforeAll(async () => {
	const memberPathsModulePath = '../../src/internal/typedoc-plugins/all-member-pages-router/member-paths.js';
	const memberReflectionsModulePath =
		'../../src/internal/typedoc-plugins/all-member-pages-router/member-reflections.js';
	const namespacePathsModulePath = '../../src/internal/typedoc-plugins/all-member-pages-router/namespace-paths.js';

	({ getDirectMemberDirectory, getMemberDirectoryName, getReflectionFileName } = await import(memberPathsModulePath));
	({ isDirectMemberPageReflection, shouldRenderOwnPage } = await import(memberReflectionsModulePath));
	({ buildNamespacePath, isProjectNamespace } = await import(namespacePathsModulePath));
});

describe('all-member-pages-router member reflection helpers', () => {
	it('identifies direct methods on threshold-qualified class and interface owners as own-page reflections', () => {
		const ownerKinds = [ReflectionKind.Class, ReflectionKind.Interface];

		for (const ownerKind of ownerKinds) {
			expect(
				isDirectMemberPageReflection({
					kind: ReflectionKind.Method,
					parent: ownerAboveSandpackThreshold(ownerKind),
				})
			).toBe(true);
		}
	});

	it('requires property and accessor members to carry their own Sandpack examples', () => {
		const owner = ownerAboveSandpackThreshold(ReflectionKind.Class);

		expect(
			isDirectMemberPageReflection({
				kind: ReflectionKind.Property,
				parent: owner,
				comment: {
					blockTags: [sandpackExample('property')],
				},
			})
		).toBe(true);
		expect(
			isDirectMemberPageReflection({
				kind: ReflectionKind.Accessor,
				parent: owner,
				comment: {
					blockTags: [sandpackExample('accessor')],
				},
			})
		).toBe(true);
		expect(
			isDirectMemberPageReflection({
				kind: ReflectionKind.Property,
				parent: owner,
			})
		).toBe(false);
		expect(
			isDirectMemberPageReflection({
				kind: ReflectionKind.Accessor,
				parent: owner,
			})
		).toBe(false);
	});

	it('does not split constructors into own member pages', () => {
		expect(
			isDirectMemberPageReflection({
				kind: ReflectionKind.Constructor,
				parent: ownerAboveSandpackThreshold(ReflectionKind.Class),
			})
		).toBe(false);
	});

	it('does not split direct members when the owner is below the Sandpack threshold', () => {
		expect(
			isDirectMemberPageReflection({
				kind: ReflectionKind.Method,
				parent: { kind: ReflectionKind.Class, children: [] },
			})
		).toBe(false);
	});

	it('does not split nested type-literal properties into own pages', () => {
		expect(
			isDirectMemberPageReflection({
				kind: ReflectionKind.Property,
				parent: { kind: ReflectionKind.TypeLiteral },
			})
		).toBe(false);
	});

	it('preserves MemberRouter own-page policy for non-direct members', () => {
		const router = {
			membersWithOwnFile: ['Class', 'Interface'],
			kindsToString: new Map([
				[ReflectionKind.Module, 'Module'],
				[ReflectionKind.Namespace, 'Namespace'],
				[ReflectionKind.Document, 'Document'],
				[ReflectionKind.Class, 'Class'],
				[ReflectionKind.TypeAlias, 'TypeAlias'],
			]),
		};

		expect(shouldRenderOwnPage({ kind: ReflectionKind.Module }, router)).toBe(true);
		expect(shouldRenderOwnPage({ kind: ReflectionKind.Namespace }, router)).toBe(true);
		expect(shouldRenderOwnPage({ kind: ReflectionKind.Class }, router)).toBe(true);
		expect(shouldRenderOwnPage({ kind: ReflectionKind.TypeAlias }, router)).toBe(false);
	});
});

describe('all-member-pages-router member path helpers', () => {
	it('maps member kinds to grouped directories', () => {
		expect(getMemberDirectoryName(ReflectionKind.Property)).toBe('properties');
		expect(getMemberDirectoryName(ReflectionKind.Accessor)).toBe('accessors');
		expect(getMemberDirectoryName(ReflectionKind.Method)).toBe('methods');
		expect(getMemberDirectoryName(ReflectionKind.Constructor)).toBeUndefined();
	});

	it('builds member directories under the owner page', () => {
		const owner = { kind: ReflectionKind.Class, name: 'Textmodifier' };
		const router = {
			getIdealBaseName: (reflection: { name: string }) => `classes/${reflection.name}`,
		};

		expect(
			getDirectMemberDirectory(router, {
				kind: ReflectionKind.Method,
				name: 'background',
				parent: owner,
			})
		).toBe('classes/Textmodifier/methods');
	});

	it('uses the router alias as the member filename', () => {
		const router = {
			getReflectionAlias: (reflection: { name: string }) => reflection.name,
		};

		expect(getReflectionFileName(router, { kind: ReflectionKind.Method, name: 'background' })).toBe('background');
	});
});

describe('all-member-pages-router namespace path helpers', () => {
	it('detects root and nested project namespaces', () => {
		const project = { kind: ReflectionKind.Project, name: 'textmode.js' };
		const rootNamespace = { kind: ReflectionKind.Namespace, name: 'color', parent: project };
		const nestedNamespace = { kind: ReflectionKind.Namespace, name: 'tokens', parent: rootNamespace };

		expect(isProjectNamespace(rootNamespace)).toBe(true);
		expect(isProjectNamespace(nestedNamespace)).toBe(true);
		expect(
			isProjectNamespace({
				kind: ReflectionKind.Namespace,
				name: 'local',
				parent: { kind: ReflectionKind.Module },
			})
		).toBe(false);
	});

	it('builds the current flattened namespace path shape', () => {
		const project = { kind: ReflectionKind.Project, name: 'textmode.js' };
		const rootNamespace = { kind: ReflectionKind.Namespace, name: 'color', parent: project };
		const nestedNamespace = { kind: ReflectionKind.Namespace, name: 'tokens', parent: rootNamespace };
		const router = {
			directories: new Map([[ReflectionKind.Namespace, 'namespaces']]),
			getReflectionAlias: (reflection: { name: string }) => reflection.name,
		};

		expect(buildNamespacePath(router, rootNamespace)).toBe('namespaces/color');
		expect(buildNamespacePath(router, nestedNamespace)).toBe('namespaces/color/namespaces/tokens');
	});
});
