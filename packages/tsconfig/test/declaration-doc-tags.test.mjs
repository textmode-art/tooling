import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import {
	findDeclarationDocTags,
	sanitizeDeclarationDocTags,
	stripDeclarationDocTags,
} from '../src/internal/declaration-doc-tags.mjs';

describe('declaration documentation tag sanitizer', () => {
	it('removes category tags and their multiline payloads while preserving supported documentation', () => {
		const source = `/**
 * Draws a frame.
 *
 * @category Rendering
 * This category payload is not public declaration documentation.
 *
 * @categoryDescription Rendering
 * Details about the rendering category.
 *
 * @deprecated Use drawFrame instead.
 * @example
 * draw();
 * @see {@link drawFrame}
 */
export declare function draw(): void;
`;

		const result = stripDeclarationDocTags(source);

		expect(result.removedTags).toBe(2);
		expect(result.code).toContain('Draws a frame.');
		expect(result.code).toContain('@deprecated Use drawFrame instead.');
		expect(result.code).toContain('@example');
		expect(result.code).toContain('@see {@link drawFrame}');
		expect(result.code).not.toContain('@category');
		expect(result.code).not.toContain('Details about the rendering category.');
		expect(findDeclarationDocTags(result.code)).toEqual([]);
	});

	it('removes a category-only JSDoc block, including its one-line form', () => {
		const source = `/** @category Core workflow */
export declare const version: string;
`;

		const result = stripDeclarationDocTags(source);

		expect(result.removedTags).toBe(1);
		expect(result.code).not.toContain('/**');
		expect(result.code).toContain('export declare const version: string;');
	});

	it('does not change ordinary comments, quoted values, or tag-like content in fenced examples', () => {
		const source = `/**
 * Use this in a sketch.
 *
 * @example
 * \`\`\`ts
 * // @category is example text, not metadata.
 * \`\`\`
 */
export declare const example: '@category';
/* @category Core workflow */
`;

		const result = stripDeclarationDocTags(source);

		expect(result.removedTags).toBe(0);
		expect(result.code).toBe(source);
		expect(findDeclarationDocTags(result.code)).toEqual([]);
	});

	it('preserves tag-like content in tilde and variable-length fenced examples', () => {
		const source = `/**
 * @example
 * ~~~ts
 * // @category is example text, not metadata.
 * ~~~
 *
 * @example
 * \`\`\`\`ts
 * // \`\`\` does not close this fence.
 * // @category is example text, not metadata.
 * \`\`\`\`
 */
export declare const example: string;
`;

		const result = stripDeclarationDocTags(source);

		expect(result.removedTags).toBe(0);
		expect(result.code).toBe(source);
		expect(findDeclarationDocTags(result.code)).toEqual([]);
	});

	it('recognizes both prohibited tag names in declaration JSDoc only', () => {
		const source = `/**
 * @category Core workflow
 * @categoryDescription Core workflow
 * Explanation.
 */
export declare const value: string;
export declare const literal: '@categoryDescription';
`;

		expect(findDeclarationDocTags(source)).toEqual(['@category', '@categoryDescription']);
	});

	it('sanitizes every declaration extension without touching other emitted files', () => {
		const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'textmode-declaration-doc-tags-'));
		try {
			for (const extension of ['ts', 'mts', 'cts']) {
				fs.writeFileSync(
					path.join(directory, `entry.d.${extension}`),
					'/** @category Fixture */\nexport declare const value: string;\n'
				);
			}
			fs.writeFileSync(path.join(directory, 'source.ts'), '/** @category Keep */\nexport const value = true;\n');

			const result = sanitizeDeclarationDocTags(directory);

			expect(result.removedTags).toBe(3);
			for (const extension of ['ts', 'mts', 'cts']) {
				expect(fs.readFileSync(path.join(directory, `entry.d.${extension}`), 'utf8')).not.toContain(
					'@category'
				);
			}
			expect(fs.readFileSync(path.join(directory, 'source.ts'), 'utf8')).toContain('@category Keep');
		} finally {
			fs.rmSync(directory, { recursive: true, force: true });
		}
	});
});
