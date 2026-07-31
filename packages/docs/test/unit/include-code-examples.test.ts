import { beforeAll, describe, expect, it } from 'vitest';

type Helper = (...args: any[]) => any;

let ensureTrailingNewline: Helper;
let getFenceLanguage: Helper;
let normalizeIncludedExampleFenceInfo: Helper;
let extractExampleMetadata: Helper;
let stripLeadingExampleMetadata: Helper;
let stripLeadingExampleMetadataDocblock: Helper;
let transformExampleCodeBlocks: Helper;

beforeAll(async () => {
	const codeFencesModulePath = '../../src/internal/typedoc-plugins/include-code-examples/code-fences.js';
	const exampleMetadataModulePath = '../../src/internal/typedoc-plugins/include-code-examples/example-metadata.js';
	const transformMarkdownModulePath =
		'../../src/internal/typedoc-plugins/include-code-examples/transform-markdown.js';

	({ ensureTrailingNewline, getFenceLanguage, normalizeIncludedExampleFenceInfo } = await import(
		codeFencesModulePath
	));
	({ extractExampleMetadata, stripLeadingExampleMetadata, stripLeadingExampleMetadataDocblock } = await import(
		exampleMetadataModulePath
	));
	({ transformExampleCodeBlocks } = await import(transformMarkdownModulePath));
});

describe('include-code-examples metadata helpers', () => {
	it('strips only a leading sketch metadata docblock', () => {
		const source = `/**
 * @title Textmodifier.background
 */
const t = textmode.create();
`;

		expect(stripLeadingExampleMetadata(source)).toBe('const t = textmode.create();\n');
		expect(stripLeadingExampleMetadataDocblock(source)).toBe('const t = textmode.create();\n');
		expect(extractExampleMetadata(source)).toEqual({
			metadata: null,
			code: 'const t = textmode.create();\n',
		});
	});

	it('does not strip an internal or non-leading JSDoc block', () => {
		const source = `const value = 1;
/**
 * Keep this comment.
 */
const next = 2;
`;

		expect(stripLeadingExampleMetadata(source)).toBe(source);
	});
});

describe('include-code-examples code fence helpers', () => {
	it('normalizes only js info strings and preserves extra fence info', () => {
		expect(getFenceLanguage('js title="Sketch"')).toBe('js');
		expect(normalizeIncludedExampleFenceInfo('js title="Sketch"')).toBe('javascript title="Sketch"');
		expect(normalizeIncludedExampleFenceInfo('tsx title="Sketch"')).toBe('tsx title="Sketch"');
		expect(ensureTrailingNewline('const value = 1;')).toBe('const value = 1;\n');
		expect(ensureTrailingNewline('const value = 1;\n')).toBe('const value = 1;\n');
	});
});

describe('include-code-examples markdown transform', () => {
	it('converts transformed js fences to javascript and strips leading metadata', () => {
		const markdown = `### Example

\`\`\`js
/**
 * @title Textmodifier.background
 */
const t = textmode.create();
\`\`\`
`;

		expect(transformExampleCodeBlocks(markdown)).toContain(`\`\`\`javascript
const t = textmode.create();
\`\`\``);
		expect(transformExampleCodeBlocks(markdown)).not.toContain('@title Textmodifier.background');
	});

	it('leaves plain js fences unchanged when no metadata was stripped', () => {
		const markdown = `\`\`\`js
const t = textmode.create();
\`\`\`
`;

		expect(transformExampleCodeBlocks(markdown)).toBe(markdown);
	});

	it('strips multiple supported fences independently', () => {
		const markdown = `\`\`\`js
/**
 * @title First
 */
const first = true;
\`\`\`

\`\`\`ts
/**
 * @title Second
 */
const second = true;
\`\`\`
`;

		expect(transformExampleCodeBlocks(markdown)).toBe(`\`\`\`javascript
const first = true;
\`\`\`

\`\`\`ts
const second = true;
\`\`\`
`);
	});

	it('preserves CRLF line endings after stripping metadata', () => {
		const markdown = '```js\r\n/**\r\n * @title Windows\r\n */\r\nconst value = 1;\r\n```';

		expect(transformExampleCodeBlocks(markdown)).toBe('```javascript\nconst value = 1;\r\n```');
	});

	it('does not strip metadata-like comments after executable code', () => {
		const markdown = `\`\`\`js
const value = 1;
/**
 * @title Keep This
 */
\`\`\`
`;

		expect(transformExampleCodeBlocks(markdown)).toBe(markdown);
	});

	it('leaves unsupported and language-less fences unchanged', () => {
		const cssMarkdown = `\`\`\`css
/**
 * @title CSS
 */
.example {}
\`\`\`
`;
		const plainMarkdown = `\`\`\`
/**
 * @title Plain
 */
text
\`\`\`
`;

		expect(transformExampleCodeBlocks(cssMarkdown)).toBe(cssMarkdown);
		expect(transformExampleCodeBlocks(plainMarkdown)).toBe(plainMarkdown);
	});

	it('preserves supported non-js fence languages while stripping metadata', () => {
		for (const language of ['jsx', 'ts', 'tsx', 'javascript', 'typescript']) {
			const markdown = `\`\`\`${language} title="Sketch"
/**
 * @title Example
 */
const value = 1;\`\`\``;

			expect(transformExampleCodeBlocks(markdown)).toBe(`\`\`\`${language} title="Sketch"
const value = 1;
\`\`\``);
		}
	});
});
