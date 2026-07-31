import { ReflectionKind } from 'typedoc';
import { beforeAll, describe, expect, it, vi } from 'vitest';

type Helper = (...args: any[]) => any;

let hasSyntheticAccessorComment: Helper;
let load: Helper;
let normalizeAccessorComments: Helper;

beforeAll(async () => {
	const accessorCommentsModulePath =
		'../../src/internal/typedoc-plugins/accessor-docs-normalizer/accessor-comments.js';
	const pluginModulePath = '../../src/internal/typedoc-plugins/accessor-docs-normalizer/index.js';

	({ hasSyntheticAccessorComment, normalizeAccessorComments } = await import(accessorCommentsModulePath));
	({ load } = await import(pluginModulePath));
});

describe('accessor-docs-normalizer comment hydration', () => {
	it('copies setter-only comments onto undocumented accessor reflections', () => {
		const setterComment = { summary: [{ text: 'Setter summary.' }] };
		const accessor = {
			kind: ReflectionKind.Accessor,
			name: 'value',
			comment: undefined,
			setSignature: { comment: setterComment },
		};

		normalizeAccessorComments(accessor);

		expect(accessor.comment).toBe(setterComment);
		expect(hasSyntheticAccessorComment(accessor)).toBe(true);
	});

	it('preserves existing accessor comments without marking them synthetic', () => {
		const accessorComment = { summary: [{ text: 'Accessor summary.' }] };
		const getterComment = { summary: [{ text: 'Getter summary.' }] };
		const accessor = {
			kind: ReflectionKind.Accessor,
			name: 'value',
			comment: accessorComment,
			getSignature: { comment: getterComment },
		};

		normalizeAccessorComments(accessor);

		expect(accessor.comment).toBe(accessorComment);
		expect(hasSyntheticAccessorComment(accessor)).toBe(false);
	});

	it('leaves accessors without signature comments unchanged', () => {
		const accessor = {
			kind: ReflectionKind.Accessor,
			name: 'value',
			comment: undefined,
		};

		normalizeAccessorComments(accessor);

		expect(accessor.comment).toBeUndefined();
		expect(hasSyntheticAccessorComment(accessor)).toBe(false);
	});

	it('walks child reflections when a model exposes TypeDoc traversal', () => {
		const getterComment = { summary: [{ text: 'Getter summary.' }] };
		const accessor = {
			kind: ReflectionKind.Accessor,
			name: 'value',
			comment: undefined,
			getSignature: { comment: getterComment },
		};
		const model = {
			kind: ReflectionKind.Class,
			traverse(callback: (child: unknown) => boolean) {
				return callback(accessor);
			},
		};

		normalizeAccessorComments(model);

		expect(accessor.comment).toBe(getterComment);
		expect(hasSyntheticAccessorComment(accessor)).toBe(true);
	});
});

describe('accessor-docs-normalizer TypeDoc adapter', () => {
	it('can be loaded repeatedly without reapplying the markdown theme patch', () => {
		const app = { logger: { verbose: vi.fn() } };

		expect(() => {
			load(app);
			load(app);
		}).not.toThrow();
		expect(app.logger.verbose).toHaveBeenCalledTimes(2);
	});
});
