/**
 * Shared TypeScript project orchestration and declaration sanitization utilities for the `textmode.js` ecosystem.
 *
 * @packageDocumentation
 */

export {
	STRIPPED_DECLARATION_DOC_TAGS,
	findDeclarationDocTags,
	sanitizeDeclarationDocTags,
	stripDeclarationDocTags,
	type SanitizeDeclarationDocTagsResult,
	type StripDeclarationDocTagsResult,
} from './internal/declaration-doc-tags.js';
export {
	normalizeDeclarationSpecifiers,
	rewriteDeclarationSpecifiers,
	type NormalizeDeclarationSpecifiersResult,
	type RewriteDeclarationSpecifiersResult,
} from './internal/declaration-specifiers.js';

export {
	checkProject,
	describeProject,
	findUnclaimedFiles,
	type ProjectDescription,
} from './internal/check-project.js';
export { buildDeclarations, verifyDeclarations } from './internal/declarations.js';
export {
	ProjectError,
	discoverAuthoredFiles,
	resolveProject,
	type PackageManifest,
	type ResolveProjectOptions,
	type ResolvedTypeScriptProject,
} from './internal/project.js';
export { readEffectiveConfig, type EffectiveTypeScriptConfig } from './internal/typescript-compiler.js';
