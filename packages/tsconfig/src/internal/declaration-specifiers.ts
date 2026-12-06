import fs from 'node:fs';
import path from 'node:path';

import ts from 'typescript';

const DECLARATION_FILE_PATTERN = /\.d\.(?:ts|mts|cts)$/;
const EXPLICIT_SPECIFIER_EXTENSION_PATTERN = /\.(?:[cm]?js|json|d\.[cm]?ts)$/i;
const SOURCE_EXTENSION_PATTERN = /^(?!.*\.d\.[cm]?ts$)(.+)\.(?:([cm]?)ts|tsx)$/i;

const DECLARATION_TO_RUNTIME_EXTENSIONS: ReadonlyArray<readonly [string, string]> = [
	['.d.ts', '.js'],
	['.d.mts', '.mjs'],
	['.d.cts', '.cjs'],
];

/**
 * Result returned after normalizing relative module specifiers in declaration source text.
 */
export interface RewriteDeclarationSpecifiersResult {
	/** Updated declaration source text. */
	code: string;
	/** Total number of relative module specifiers rewritten. */
	rewrittenSpecifiers: number;
}

/**
 * Result returned after normalizing relative module specifiers across all declaration files in a directory.
 */
export interface NormalizeDeclarationSpecifiersResult {
	/** Absolute paths of files that were modified on disk. */
	changedFiles: string[];
	/** Total number of relative module specifiers rewritten across all files. */
	rewrittenSpecifiers: number;
}

interface TextReplacement {
	start: number;
	end: number;
	value: string;
}

function isExistingFile(filePath: string): boolean {
	try {
		return fs.statSync(filePath).isFile();
	} catch {
		return false;
	}
}

function isRelativeSpecifier(specifier: string): boolean {
	return specifier === '.' || specifier === '..' || specifier.startsWith('./') || specifier.startsWith('../');
}

function resolveRelativeSpecifier(specifier: string, directory: string): string | null {
	if (!isRelativeSpecifier(specifier)) return null;
	if (specifier.includes('?') || specifier.includes('#')) return null;
	if (EXPLICIT_SPECIFIER_EXTENSION_PATTERN.test(specifier)) return null;

	const sourceMatch = SOURCE_EXTENSION_PATTERN.exec(specifier);
	if (sourceMatch) {
		const base = sourceMatch[1];
		const modulePrefix = (sourceMatch[2] ?? '').toLowerCase();
		const declarationTarget = path.resolve(directory, `${base}.d.${modulePrefix}ts`);
		return isExistingFile(declarationTarget) ? `${base}.${modulePrefix}js` : null;
	}

	const isDirectoryOnly =
		specifier === '.' ||
		specifier === '..' ||
		specifier.endsWith('/') ||
		specifier.endsWith('/.') ||
		specifier.endsWith('/..');
	const base = specifier === '.' || specifier === '..' ? specifier : specifier.replace(/\/+$/, '');
	const resolved = path.resolve(directory, base);

	if (!isDirectoryOnly) {
		for (const [declarationExtension, runtimeExtension] of DECLARATION_TO_RUNTIME_EXTENSIONS) {
			if (isExistingFile(`${resolved}${declarationExtension}`)) {
				return `${base}${runtimeExtension}`;
			}
		}
	}

	for (const [declarationExtension, runtimeExtension] of DECLARATION_TO_RUNTIME_EXTENSIONS) {
		if (isExistingFile(path.join(resolved, `index${declarationExtension}`))) {
			return `${base}/index${runtimeExtension}`;
		}
	}

	return null;
}

function collectSpecifierLiterals(sourceFile: ts.SourceFile): ts.StringLiteral[] {
	const literals: ts.StringLiteral[] = [];

	function visit(node: ts.Node): void {
		if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
			literals.push(node.moduleSpecifier);
		} else if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
			literals.push(node.moduleSpecifier);
		} else if (ts.isModuleDeclaration(node) && ts.isStringLiteral(node.name)) {
			literals.push(node.name);
		} else if (
			ts.isImportTypeNode(node) &&
			ts.isLiteralTypeNode(node.argument) &&
			ts.isStringLiteral(node.argument.literal)
		) {
			literals.push(node.argument.literal);
		} else if (ts.isExternalModuleReference(node) && ts.isStringLiteral(node.expression)) {
			literals.push(node.expression);
		}
		ts.forEachChild(node, visit);
	}

	visit(sourceFile);
	return literals;
}

function declarationFiles(directory: string, files: string[] = []): string[] {
	if (!fs.existsSync(directory)) return files;
	for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
		if (entry.isSymbolicLink()) continue;
		const filePath = path.join(directory, entry.name);
		if (entry.isDirectory()) {
			declarationFiles(filePath, files);
		} else if (entry.isFile() && DECLARATION_FILE_PATTERN.test(entry.name)) {
			files.push(filePath);
		}
	}
	return files.sort();
}

/**
 * Rewrite relative module specifiers in declaration source text to explicit ESM extensions for NodeNext compatibility.
 *
 * Resolves extensionless file imports, directory barrel imports, and TypeScript source extensions against emitted
 * declaration files on disk while leaving comments, string literal types, and non-relative specifiers untouched.
 *
 * @param source - Declaration file source text.
 * @param filePath - Path to the declaration file on disk, used to resolve relative targets.
 * @returns The transformed source text and the count of rewritten specifiers.
 */
export function rewriteDeclarationSpecifiers(source: string, filePath: string): RewriteDeclarationSpecifiersResult {
	const directory = path.dirname(path.resolve(filePath));
	const sourceFile = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, false, ts.ScriptKind.TS);
	const replacements: TextReplacement[] = [];

	for (const literal of collectSpecifierLiterals(sourceFile)) {
		const rewritten = resolveRelativeSpecifier(literal.text, directory);
		if (!rewritten || rewritten === literal.text) continue;
		replacements.push({
			start: literal.getStart(sourceFile) + 1,
			end: literal.getEnd() - 1,
			value: rewritten,
		});
	}

	if (replacements.length === 0) {
		return { code: source, rewrittenSpecifiers: 0 };
	}

	let code = source;
	for (const replacement of replacements.sort((left, right) => right.start - left.start)) {
		code = `${code.slice(0, replacement.start)}${replacement.value}${code.slice(replacement.end)}`;
	}

	return { code, rewrittenSpecifiers: replacements.length };
}

/**
 * Recursively normalize relative module specifiers across emitted `.d.ts`, `.d.mts`, and `.d.cts` files in a directory.
 *
 * @param directory - Directory containing emitted declaration files.
 * @returns The modified file paths and total count of rewritten specifiers.
 */
export function normalizeDeclarationSpecifiers(directory: string): NormalizeDeclarationSpecifiersResult {
	const changedFiles: string[] = [];
	let rewrittenSpecifiers = 0;

	for (const filePath of declarationFiles(directory)) {
		const source = fs.readFileSync(filePath, 'utf8');
		const result = rewriteDeclarationSpecifiers(source, filePath);
		rewrittenSpecifiers += result.rewrittenSpecifiers;
		if (result.code !== source) {
			fs.writeFileSync(filePath, result.code);
			changedFiles.push(filePath);
		}
	}

	return { changedFiles, rewrittenSpecifiers };
}
