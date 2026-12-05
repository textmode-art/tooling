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
	ProjectError,
	buildDeclarations,
	checkProject,
	describeProject,
	discoverAuthoredFiles,
	findUnclaimedFiles,
	readEffectiveConfig,
	resolveProject,
	verifyDeclarations,
	type EffectiveTypeScriptConfig,
	type PackageManifest,
	type ProjectDescription,
	type ResolveProjectOptions,
	type ResolvedTypeScriptProject,
} from './internal/project.js';
