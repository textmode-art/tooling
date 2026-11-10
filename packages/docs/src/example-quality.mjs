import fs from 'node:fs';
import ts from 'typescript';

/** Count physical lines without counting a terminating newline as another line. */
export function countSketchLines(content) {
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
export function findLabelDeclaration(content) {
	const source = ts.createSourceFile('sketch.js', content, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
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
export function checkExampleQuality(filePath, { title } = {}) {
	const content = fs.readFileSync(filePath, 'utf8');
	const source = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
	const issues = [];
	const review = [];
	const lineCount = countSketchLines(content);
	if (lineCount > 100) issues.push(`Sketch has ${lineCount} lines; maximum is 100.`);
	for (const diagnostic of source.parseDiagnostics) {
		issues.push(`Syntax: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ')}`);
	}
	const header = content.match(/^\s*\/\*\*([\s\S]*?)\*\//);
	const headerTitle = header?.[1].match(/@title\s+([^\r\n*]+)/)?.[1].trim();
	if (!headerTitle) issues.push('Missing @title in the leading JSDoc header.');
	else if (title && headerTitle !== title)
		issues.push(`Header title "${headerTitle}" does not match manifest title "${title}".`);

	const layers = new Set();
	const callbacks = [];
	function visit(node) {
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
	const palette = {
		'120,240,180': 'title color',
		'70,100,140': 'divider color',
		'140,210,255': 'concept color',
		'140,160,190': 'explanation color',
		'140,255,200': 'live value color',
		'255,200,80': 'interaction color',
	};
	for (const callback of layerCallbacks) {
		function inspect(node) {
			if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
				const method = node.expression.name.text;
				const rgb = node.arguments
					.slice(0, 3)
					.map((arg) => (ts.isNumericLiteral(arg) ? arg.text : '?'))
					.join(',');
				if (method === 'charColor' && palette[rgb]) recognizedDefaults.add(palette[rgb]);
				if (method === 'cellColor' && rgb === '6,10,22') recognizedDefaults.add('panel color');
			}
			if (
				ts.isCallExpression(node) &&
				ts.isPropertyAccessExpression(node.expression) &&
				node.expression.name.text === 'print'
			) {
				foundPrint = true;
				const value = node.arguments[0];
				if (value && (ts.isStringLiteral(value) || ts.isNoSubstitutionTemplateLiteral(value))) {
					if (value.text === '-'.repeat(36)) recognizedDefaults.add('36-character divider');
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
						if (length > 40)
							issues.push(`Possible label row has ${length} displayed characters; maximum is 40.`);
					}
				} else dynamic = true;
			}
			ts.forEachChild(node, inspect);
		}
		for (const arg of callback.arguments)
			if (ts.isArrowFunction(arg) || ts.isFunctionExpression(arg)) inspect(arg.body);
	}
	if (!foundPrint) review.push('Label text could not be identified statically; inspect row lengths and content.');
	if (dynamic) review.push('Dynamic label text needs runtime observation and a bound of 40 displayed characters.');
	review.push('Inspect label layer identity, opaque panel, layout, palette, readability, and educational quality.');
	return { lineCount, issues, review, recognizedDefaults: [...recognizedDefaults] };
}
