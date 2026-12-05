import ts from 'typescript';

import { LABEL_SCHEMA } from './internal/lib/label-schema.js';
import { checkSketchTitle } from './internal/lib/sketch-title.js';

/**
 * Static quality checks returned by {@link analyzeExampleSource}.
 */
export interface ExampleQualityResult {
	/** Total number of lines in the sketch source. */
	lineCount: number;
	/** Definite policy or syntax violations found statically. */
	issues: string[];
	/** Manual visual or runtime review reminders. */
	review: string[];
	/** Recognized label palette or divider defaults detected in the sketch. */
	recognizedDefaults: string[];
}

/**
 * Location of a conventional top-level `const label... = <instance>.layers.add(...)` declaration.
 */
export interface LabelDeclarationInfo {
	/** Character end offset of the declaration statement. */
	end: number;
	/** Variable identifier of the label layer. */
	layer: string;
	/** Variable identifier of the `textmode` instance. */
	instance: string;
}

/**
 * Complete static analysis output returned by {@link analyzeExampleSource}.
 */
export interface ExampleSourceAnalysis extends ExampleQualityResult {
	/** Conventional top-level label layer declaration, or `null` if none was found. */
	labelDeclaration: LabelDeclarationInfo | null;
}

/**
 * Options accepted by {@link analyzeExampleSource}.
 */
export interface AnalyzeExampleSourceOptions {
	/** Expected manifest title verified against the sketch `@title` tag. */
	title?: string;
	/** Virtual or real filename used for TypeScript parser diagnostics. Defaults to `'sketch.js'`. */
	fileName?: string;
}

function countSketchLines(content: string): number {
	if (!content) return 0;
	const lines = content.split(/\r\n|\r|\n/);
	if (/\r\n$|[\r\n]$/.test(content)) lines.pop();
	return lines.length;
}

/**
 * Count Unicode code points in a displayed label row after stripping supported formatting tags.
 *
 * @param value - Row text to measure.
 * @param markup - When `true` (default), strips recognized `[fg=...]`, `[bg=...]`, `[inv]`, `[rot]`, `[fx]`, and `[fy]` markup tags.
 * @returns Displayed character count.
 */
export function displayedRowLength(value: string, markup = true): number {
	const text = markup ? value.replace(/\[\/?(?:fg|bg|inv|rot|fx|fy)(?:=[^\]]*)?\]/gi, '') : value;
	return [...text].length;
}

function findLabelLayerDeclaration(source: ts.SourceFile): LabelDeclarationInfo | null {
	for (const statement of source.statements) {
		if (!ts.isVariableStatement(statement) || !(statement.declarationList.flags & ts.NodeFlags.Const)) continue;
		for (const declaration of statement.declarationList.declarations) {
			if (!ts.isIdentifier(declaration.name) || !/^label\w*$/i.test(declaration.name.text)) continue;
			const init = declaration.initializer;
			if (
				!init ||
				!ts.isCallExpression(init) ||
				!ts.isPropertyAccessExpression(init.expression) ||
				init.expression.name.text !== 'add'
			)
				continue;
			const layers = init.expression.expression;
			if (
				!ts.isPropertyAccessExpression(layers) ||
				layers.name.text !== 'layers' ||
				!ts.isIdentifier(layers.expression)
			)
				continue;
			return { end: statement.end, layer: declaration.name.text, instance: layers.expression.text };
		}
	}
	return null;
}

function getSyntaxDiagnostics(content: string, fileName: string): readonly ts.Diagnostic[] {
	const result = ts.transpileModule(content, {
		fileName,
		reportDiagnostics: true,
		compilerOptions: {
			allowJs: true,
			target: ts.ScriptTarget.ESNext,
		},
	});
	return result.diagnostics ?? [];
}

function collectSyntaxAndHeaderIssues(
	content: string,
	fileName: string,
	expectedTitle: string | undefined,
	lineCount: number
): string[] {
	const issues: string[] = [];
	if (lineCount > 100) issues.push(`Sketch has ${lineCount} lines; maximum is 100.`);
	for (const diagnostic of getSyntaxDiagnostics(content, fileName)) {
		issues.push(`Syntax: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ')}`);
	}
	const titleCheck = checkSketchTitle(content, expectedTitle);
	if (titleCheck.kind === 'missing') issues.push('Missing @title in the leading JSDoc header.');
	else if (titleCheck.kind === 'mismatch')
		issues.push(`Header title "${titleCheck.actual}" does not match manifest title "${expectedTitle}".`);
	return issues;
}

function findTextmodeInstances(source: ts.SourceFile): Set<string> {
	const instances = new Set<string>();
	function visit(node: ts.Node): void {
		if (
			ts.isVariableDeclaration(node) &&
			ts.isIdentifier(node.name) &&
			node.initializer &&
			ts.isCallExpression(node.initializer) &&
			node.initializer.expression.getText(source) === 'textmode.create'
		)
			instances.add(node.name.text);
		ts.forEachChild(node, visit);
	}
	visit(source);
	return instances;
}

function collectSketchFacts(source: ts.SourceFile, issues: string[]) {
	// Collect instances first so resize calls can be matched regardless of declaration order.
	const instances = findTextmodeInstances(source);
	const layerNames = new Set<string>();
	const drawCalls: ts.CallExpression[] = [];
	let createOptions: ts.Expression | undefined;
	let hasResizeHandler = false;
	let hasViewportResize = false;
	function visit(node: ts.Node): void {
		if (ts.isFunctionDeclaration(node) && node.name?.text === 'windowResized') hasResizeHandler = true;
		if (ts.isVariableDeclarationList(node) && !(node.flags & (ts.NodeFlags.Const | ts.NodeFlags.Let))) {
			issues.push('Do not use `var`; prefer `const` or `let`.');
		}
		if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
			const method = node.expression.name.text;
			if (method === 'create' && node.expression.expression.getText(source) === 'textmode')
				createOptions = node.arguments[0];
			if (method === 'windowResized' && instances.has(node.expression.expression.getText(source)))
				hasResizeHandler = true;
			if (
				method === 'resizeCanvas' &&
				instances.has(node.expression.expression.getText(source)) &&
				node.arguments[0]?.getText(source) === 'window.innerWidth' &&
				node.arguments[1]?.getText(source) === 'window.innerHeight'
			)
				hasViewportResize = true;
		}
		if (
			ts.isCallExpression(node) &&
			ts.isIdentifier(node.expression) &&
			node.expression.text === 'resizeCanvas' &&
			node.arguments[0]?.getText(source) === 'window.innerWidth' &&
			node.arguments[1]?.getText(source) === 'window.innerHeight'
		)
			hasViewportResize = true;
		if (
			ts.isVariableDeclaration(node) &&
			ts.isIdentifier(node.name) &&
			node.initializer &&
			ts.isCallExpression(node.initializer)
		) {
			const call = node.initializer.expression;
			if (
				ts.isPropertyAccessExpression(call) &&
				call.name.text === 'add' &&
				ts.isPropertyAccessExpression(call.expression) &&
				call.expression.name.text === 'layers'
			)
				layerNames.add(node.name.text);
		}
		if (
			ts.isCallExpression(node) &&
			ts.isPropertyAccessExpression(node.expression) &&
			node.expression.name.text === 'draw' &&
			ts.isIdentifier(node.expression.expression)
		)
			drawCalls.push(node);
		ts.forEachChild(node, visit);
	}
	visit(source);
	const labelDrawCalls = drawCalls.filter((node) => {
		if (!ts.isPropertyAccessExpression(node.expression) || !ts.isIdentifier(node.expression.expression)) {
			return false;
		}
		const name = node.expression.expression.text;
		return layerNames.has(name) && /label/i.test(name);
	});
	return { createOptions, hasResizeHandler, hasViewportResize, labelDrawCalls };
}

function checkViewport(
	source: ts.SourceFile,
	{ createOptions, hasResizeHandler, hasViewportResize }: ReturnType<typeof collectSketchFacts>,
	{ issues, review }: Pick<ExampleQualityResult, 'issues' | 'review'>
): void {
	if (!createOptions || !ts.isObjectLiteralExpression(createOptions)) {
		review.push('Could not establish viewport sizing in textmode.create options.');
	} else {
		const options = new Map(
			createOptions.properties
				.filter(ts.isPropertyAssignment)
				.map((property) => [property.name.getText(source), property.initializer])
		);
		for (const [name, expected] of [
			['width', 'window.innerWidth'],
			['height', 'window.innerHeight'],
		] as const) {
			const option = options.get(name);
			if (
				createOptions.properties.some(ts.isSpreadAssignment) ||
				(option && !ts.isNumericLiteral(option) && option.getText(source) !== expected)
			)
				review.push(`Check \`${name}\` in create options; its value cannot be established statically.`);
			else if (!option || option.getText(source) !== expected)
				issues.push(`\`${name}\` must be set to \`${expected}\` in create options.`);
		}
		const fontSize = options.get('fontSize');
		if (fontSize && ts.isNumericLiteral(fontSize) && ![8, 16, 32].includes(Number(fontSize.text)))
			issues.push('Literal `fontSize` must be 8, 16, or 32.');
	}
	if (!hasResizeHandler || !hasViewportResize) review.push('Check the resize handler and viewport resize behavior.');
}

function inspectLabelDrawCalls(
	source: ts.SourceFile,
	labelDrawCalls: readonly ts.CallExpression[],
	{ issues, review }: Pick<ExampleQualityResult, 'issues' | 'review'>
): string[] {
	if (!labelDrawCalls.length)
		review.push('Could not establish a dedicated label layer and draw callback; inspect it manually.');
	let foundPrintCall = false;
	let hasDynamicLabelText = false;
	const recognizedDefaults = new Set<string>();
	const palette = LABEL_SCHEMA.palette;
	for (const callback of labelDrawCalls) {
		function inspect(node: ts.Node): void {
			if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
				const method = node.expression.name.text;
				const rgb = node.arguments
					.slice(0, 3)
					.map((arg) => (ts.isNumericLiteral(arg) ? arg.text : '?'))
					.join(',');
				if (method === 'charColor' && palette[rgb]) recognizedDefaults.add(palette[rgb]);
				if (method === 'cellColor' && rgb === LABEL_SCHEMA.panelColor) recognizedDefaults.add('panel color');
			}
			if (
				ts.isCallExpression(node) &&
				ts.isPropertyAccessExpression(node.expression) &&
				node.expression.name.text === 'print'
			) {
				foundPrintCall = true;
				const value = node.arguments[0];
				if (value && (ts.isStringLiteral(value) || ts.isNoSubstitutionTemplateLiteral(value))) {
					if (value.text === '-'.repeat(LABEL_SCHEMA.dividerLength))
						recognizedDefaults.add(`${LABEL_SCHEMA.dividerLength}-character divider`);
					const options = node.arguments[3];
					const markupDisabled =
						options &&
						ts.isObjectLiteralExpression(options) &&
						options.properties.some(
							(p) =>
								ts.isPropertyAssignment(p) &&
								p.name.getText(source) === 'markup' &&
								p.initializer.kind === ts.SyntaxKind.FalseKeyword
						);
					if (/[\r\n\t]/.test(value.text) || (options && !ts.isObjectLiteralExpression(options))) {
						review.push('Label text or print options need review to establish displayed row lengths.');
					} else {
						const length = displayedRowLength(value.text, !markupDisabled);
						if (length > LABEL_SCHEMA.rowLimit)
							issues.push(
								`Possible label row has ${length} displayed characters; maximum is ${LABEL_SCHEMA.rowLimit}.`
							);
					}
				} else hasDynamicLabelText = true;
			}
			ts.forEachChild(node, inspect);
		}
		for (const arg of callback.arguments)
			if (ts.isArrowFunction(arg) || ts.isFunctionExpression(arg)) inspect(arg.body);
	}
	if (!foundPrintCall) review.push('Label text could not be identified statically; inspect row lengths and content.');
	if (hasDynamicLabelText)
		review.push(
			`Dynamic label text needs runtime observation and a bound of ${LABEL_SCHEMA.rowLimit} displayed characters.`
		);
	review.push('Inspect label layer identity, opaque panel, layout, palette, readability, and educational quality.');
	return [...recognizedDefaults];
}

/**
 * Analyze a `textmode.js` example sketch for static syntax, header, viewport, and label policy compliance.
 *
 * A definite policy violation appears in `issues`. Checks that require runtime or visual evidence appear in `review`.
 *
 * @param content - JavaScript sketch source text.
 * @param options - Optional expected manifest title and filename.
 * @returns Line count, definite issues, review reminders, recognized defaults, and optional label declaration info.
 */
export function analyzeExampleSource(
	content: string,
	options: AnalyzeExampleSourceOptions = {}
): ExampleSourceAnalysis {
	const { title, fileName = 'sketch.js' } = options;
	const source = ts.createSourceFile(fileName, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
	const lineCount = countSketchLines(content);
	const issues = collectSyntaxAndHeaderIssues(content, fileName, title, lineCount);
	const review: string[] = [];
	const facts = collectSketchFacts(source, issues);
	checkViewport(source, facts, { issues, review });
	const recognizedDefaults = inspectLabelDrawCalls(source, facts.labelDrawCalls, { issues, review });

	return {
		lineCount,
		issues,
		review,
		recognizedDefaults,
		labelDeclaration: findLabelLayerDeclaration(source),
	};
}
