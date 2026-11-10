import ts from 'typescript';
import { checkSketchTitle } from './internal/lib/sketch-title.mjs';
import { LABEL_SCHEMA } from './internal/lib/label-schema.mjs';

function countSketchLines(content) {
	if (!content) return 0;
	const lines = content.split(/\r\n|\r|\n/);
	if (/\r\n$|[\r\n]$/.test(content)) lines.pop();
	return lines.length;
}

/** Strip supported formatting tags before counting displayed characters. */
export function displayedRowLength(value, markup = true) {
	const text = markup ? value.replace(/\[\/?(?:fg|bg|inv|rot|fx|fy)(?:=[^\]]*)?\]/gi, '') : value;
	return [...text].length;
}

/** Locate a conventional top-level label declaration for optional observation. */
function labelDeclaration(source) {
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

/** Check what can be established from source; leave visual and dynamic claims for review. */
export function analyzeExampleSource(content, { title, fileName = 'sketch.js' } = {}) {
	const source = ts.createSourceFile(fileName, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
	const issues = [];
	const review = [];
	const lineCount = countSketchLines(content);
	if (lineCount > 100) issues.push(`Sketch has ${lineCount} lines; maximum is 100.`);
	for (const diagnostic of source.parseDiagnostics) {
		issues.push(`Syntax: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ')}`);
	}
	const titleCheck = checkSketchTitle(content, title);
	if (titleCheck.kind === 'missing') issues.push('Missing @title in the leading JSDoc header.');
	else if (titleCheck.kind === 'mismatch')
		issues.push(`Header title "${titleCheck.actual}" does not match manifest title "${title}".`);

	const layers = new Set();
	const callbacks = [];
	const instances = new Set();
	function findInstances(node) {
		if (
			ts.isVariableDeclaration(node) &&
			ts.isIdentifier(node.name) &&
			node.initializer &&
			ts.isCallExpression(node.initializer) &&
			node.initializer.expression.getText(source) === 'textmode.create'
		)
			instances.add(node.name.text);
		ts.forEachChild(node, findInstances);
	}
	findInstances(source);
	let createOptions;
	let hasResizeHandler = false;
	let hasViewportResize = false;
	function visit(node) {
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
				layers.add(node.name.text);
		}
		if (
			ts.isCallExpression(node) &&
			ts.isPropertyAccessExpression(node.expression) &&
			node.expression.name.text === 'draw' &&
			ts.isIdentifier(node.expression.expression)
		)
			callbacks.push(node);
		ts.forEachChild(node, visit);
	}
	visit(source);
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
		]) {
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
	// A layer name alone does not prove intent, but it limits definite row checks
	// to the conventional label callback instead of unrelated artwork text.
	const layerCallbacks = callbacks.filter(
		(node) => layers.has(node.expression.expression.text) && /label/i.test(node.expression.expression.text)
	);
	if (!layerCallbacks.length)
		review.push('Could not establish a dedicated label layer and draw callback; inspect it manually.');
	let foundPrint = false;
	let dynamic = false;
	const recognizedDefaults = new Set();
	const palette = LABEL_SCHEMA.palette;
	for (const callback of layerCallbacks) {
		function inspect(node) {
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
				foundPrint = true;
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
				} else dynamic = true;
			}
			ts.forEachChild(node, inspect);
		}
		for (const arg of callback.arguments)
			if (ts.isArrowFunction(arg) || ts.isFunctionExpression(arg)) inspect(arg.body);
	}
	if (!foundPrint) review.push('Label text could not be identified statically; inspect row lengths and content.');
	if (dynamic)
		review.push(
			`Dynamic label text needs runtime observation and a bound of ${LABEL_SCHEMA.rowLimit} displayed characters.`
		);
	review.push('Inspect label layer identity, opaque panel, layout, palette, readability, and educational quality.');
	return {
		lineCount,
		issues,
		review,
		recognizedDefaults: [...recognizedDefaults],
		labelDeclaration: labelDeclaration(source),
	};
}
