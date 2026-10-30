import { ReflectionKind } from 'typedoc';
import { beforeAll, describe, expect, it } from 'vitest';

type Helper = (...args: any[]) => any;

let extractDescription: Helper;
let generateFallbackDescription: Helper;
let sanitizeForYaml: Helper;
let buildApiFrontmatter: Helper;
let removeUndefinedValues: Helper;
let getCategoryForKind: Helper;
let getEcosystemName: Helper;
let getHasConstructor: Helper;
let getIsInterface: Helper;
let getNamespacePath: Helper;
let getOwnerName: Helper;
let isInNamespace: Helper;

beforeAll(async () => {
	const descriptionsModulePath = '../../src/internal/typedoc-plugins/api-frontmatter/descriptions.js';
	const frontmatterModulePath = '../../src/internal/typedoc-plugins/api-frontmatter/frontmatter.js';
	const libraryContextModulePath = '../../src/internal/typedoc-plugins/api-frontmatter/library-context.js';
	const reflectionMetadataModulePath = '../../src/internal/typedoc-plugins/api-frontmatter/reflection-metadata.js';

	({ extractDescription, generateFallbackDescription, sanitizeForYaml } = await import(descriptionsModulePath));
	({ buildApiFrontmatter, removeUndefinedValues } = await import(frontmatterModulePath));
	({ getEcosystemName } = await import(libraryContextModulePath));
	({ getCategoryForKind, getHasConstructor, getIsInterface, getNamespacePath, getOwnerName, isInNamespace } =
		await import(reflectionMetadataModulePath));
});

const library = {
	name: 'textmode.js',
	description: 'textmode.js package description',
	ecosystem: 'textmode.js',
};

function comment(text: string) {
	return {
		summary: [{ text }],
	};
}

describe('api-frontmatter description helpers', () => {
	it('extracts descriptions from reflection and signature comments', () => {
		expect(
			extractDescription(
				{
					kind: ReflectionKind.Class,
					name: 'Textmodifier',
					comment: comment('Main summary.\n\nLonger details.'),
				},
				library
			)
		).toBe('Main summary.');

		expect(
			extractDescription(
				{
					kind: ReflectionKind.Method,
					name: 'background',
					signatures: [{ comment: comment('Signature summary.') }],
				},
				library
			)
		).toBe('Signature summary.');

		expect(
			extractDescription(
				{
					kind: ReflectionKind.Accessor,
					name: 'grid',
					getSignature: { comment: comment('Getter summary.') },
				},
				library
			)
		).toBe('Getter summary.');

		expect(
			extractDescription(
				{
					kind: ReflectionKind.Accessor,
					name: 'cols',
					setSignature: { comment: comment('Setter summary.') },
				},
				library
			)
		).toBe('Setter summary.');
	});

	it('uses package metadata for the project index even when TypeDoc has a project comment', () => {
		expect(
			extractDescription(
				{
					kind: ReflectionKind.Project,
					name: 'textmode.js',
					comment: comment('Project comment should not replace package metadata.'),
				},
				library
			)
		).toBe('textmode.js package description');
	});

	it('sanitizes and truncates YAML descriptions', () => {
		expect(sanitizeForYaml('Use [`color`](https://example.com) with `alpha` at https://textmode.art.')).toBe(
			'Use color with alpha at'
		);

		const description = extractDescription(
			{
				kind: ReflectionKind.Function,
				name: 'longFunction',
				comment: comment('x'.repeat(180)),
			},
			library
		);

		expect(description).toHaveLength(160);
		expect(description.endsWith('...')).toBe(true);
	});

	it('generates fallback descriptions from reflection kind templates', () => {
		const expectedDescriptions = new Map([
			[ReflectionKind.Class, 'API documentation for the Example class in textmode.js.'],
			[ReflectionKind.Interface, 'API documentation for the Example interface in textmode.js.'],
			[ReflectionKind.Enum, 'Example enumeration values and usage in textmode.js.'],
			[ReflectionKind.Function, 'Example function API reference for textmode.js.'],
			[ReflectionKind.TypeAlias, 'Example type definition and usage in textmode.js.'],
			[ReflectionKind.Variable, 'Example variable reference in textmode.js.'],
			[ReflectionKind.Property, 'Example property reference for textmode.js.'],
			[ReflectionKind.Accessor, 'Example accessor reference for textmode.js.'],
			[ReflectionKind.Method, 'Example method reference for textmode.js.'],
			[ReflectionKind.Constructor, 'Example constructor reference for textmode.js.'],
			[ReflectionKind.Namespace, 'Example namespace - types and utilities in textmode.js.'],
			[ReflectionKind.Module, 'API reference documentation for Example.'],
		]);

		for (const [kind, expectedDescription] of expectedDescriptions) {
			expect(generateFallbackDescription({ kind, name: 'Example' }, library)).toBe(expectedDescription);
		}
		expect(generateFallbackDescription({ kind: ReflectionKind.Project, name: 'textmode.js' }, library)).toBe(
			'textmode.js package description'
		);
	});
});

describe('api-frontmatter library context helpers', () => {
	it('maps textmode packages into the textmode.js ecosystem', () => {
		expect(getEcosystemName('textmode.js')).toBe('textmode.js');
		expect(getEcosystemName('textmode.synth.js')).toBe('textmode.js');
		expect(getEcosystemName('other-library')).toBe('other-library');
	});
});

describe('api-frontmatter reflection metadata helpers', () => {
	it('derives category, namespace, owner, class, and interface metadata', () => {
		const namespace = { kind: ReflectionKind.Namespace, name: 'color' };
		const owner = { kind: ReflectionKind.Class, name: 'Textmodifier', parent: namespace };
		const method = { kind: ReflectionKind.Method, name: 'background', parent: owner };
		const classWithConstructor = {
			kind: ReflectionKind.Class,
			name: 'Example',
			children: [{ kind: ReflectionKind.Constructor, name: 'constructor' }],
		};

		expect(getCategoryForKind(ReflectionKind.Method)).toBe('Methods');
		expect(isInNamespace(method)).toBe(true);
		expect(getNamespacePath(method)).toBe('color');
		expect(getOwnerName(method)).toBe('Textmodifier');
		expect(getHasConstructor(classWithConstructor)).toBe(true);
		expect(getIsInterface({ kind: ReflectionKind.Interface, name: 'Options' })).toBe(true);
	});

	it('keeps namespace and owner traversal working through nested parents', () => {
		const rootNamespace = { kind: ReflectionKind.Namespace, name: 'color' };
		const nestedNamespace = { kind: ReflectionKind.Namespace, name: 'tokens', parent: rootNamespace };
		const owner = { kind: ReflectionKind.Interface, name: 'Palette', parent: nestedNamespace };
		const property = { kind: ReflectionKind.Property, name: 'entries', parent: owner };

		expect(isInNamespace(property)).toBe(true);
		expect(getNamespacePath(property)).toBe('color.tokens');
		expect(getOwnerName(property)).toBe('Palette');
	});
});

describe('api-frontmatter builder', () => {
	it('merges existing frontmatter and removes undefined values', () => {
		const namespace = { kind: ReflectionKind.Namespace, name: 'color' };
		const owner = { kind: ReflectionKind.Class, name: 'Textmodifier', parent: namespace };
		const method = {
			kind: ReflectionKind.Method,
			name: 'background',
			parent: owner,
			comment: comment('Current background color.'),
		};

		const frontmatter = buildApiFrontmatter(
			method,
			{ layout: 'doc', editLink: true, owner: 'previous', lastModified: '2026-08-24' },
			library
		);

		expect(frontmatter).toMatchObject({
			layout: 'doc',
			editLink: true,
			title: 'background',
			description: 'Current background color.',
			category: 'Methods',
			api: true,
			owner: 'Textmodifier',
			namespace: 'color',
			kind: 'Method',
			lastModified: '2026-08-24',
		});
		expect(frontmatter).not.toHaveProperty('ecosystem');
		expect(frontmatter).not.toHaveProperty('hasConstructor');
		expect(frontmatter).not.toHaveProperty('isInterface');

		expect(removeUndefinedValues({ kept: false, removed: undefined })).toEqual({ kept: false });
	});

	it('passes the editLink value through from existing frontmatter without rewriting it', () => {
		const namespace = { kind: ReflectionKind.Namespace, name: 'color' };
		const owner = { kind: ReflectionKind.Class, name: 'Textmodifier', parent: namespace };
		const method = {
			kind: ReflectionKind.Method,
			name: 'background',
			parent: owner,
			comment: comment('Current background color.'),
		};

		const enabled = buildApiFrontmatter(method, { layout: 'doc', editLink: true }, library);
		expect(enabled).toMatchObject({ editLink: true });

		const disabled = buildApiFrontmatter(method, { layout: 'doc', editLink: false }, library);
		expect(disabled).toMatchObject({ editLink: false });

		// When the runner omits editLink entirely, the plugin must not synthesize one.
		const omitted = buildApiFrontmatter(method, { layout: 'doc' }, library);
		expect(omitted).not.toHaveProperty('editLink');
		expect(omitted).not.toHaveProperty('lastModified');
	});
});
