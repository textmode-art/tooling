import path from 'node:path';

const DEFAULT_TARGET_KINDS =
	128 | // ReflectionKind.Class
	256 | // ReflectionKind.Interface
	2097152 | // ReflectionKind.TypeAlias
	8 | // ReflectionKind.Enum
	32 | // ReflectionKind.Variable
	64 | // ReflectionKind.Function
	2048 | // ReflectionKind.Method
	262144 | // ReflectionKind.Accessor
	1024; // ReflectionKind.Property

const DEFAULT_EXAMPLE_TARGET_KINDS = 64 | 2048;
const DEFAULT_ACCESSOR_TARGET_KIND = 262144;

function sourceRootsForEntryPoints(entryPoints) {
	return Array.from(
		new Set(
			entryPoints.map((entryPoint) => {
				const firstSegment = entryPoint.path.split(/[\\/]/)[0];
				return path.resolve(firstSegment);
			})
		)
	);
}

export function createConfig({
	apiBaseUrl,
	apiDocsDir,
	checkExampleGallerySourceBase = true,
	checkExampleSketches,
	docstringTargetKinds,
	docstringTargetKindsWithAccessors,
	entryPoints,
	exampleTargetKinds,
	exampleTargetKindsWithAccessors,
	packageName,
	sourceRoots,
	targetKinds = DEFAULT_TARGET_KINDS,
}) {
	if (!packageName) {
		throw new Error('textmode tooling config requires packageName.');
	}
	if (!apiBaseUrl) {
		throw new Error('textmode tooling config requires apiBaseUrl.');
	}
	if (!Array.isArray(entryPoints) || entryPoints.length === 0) {
		throw new Error('textmode tooling config requires at least one entry point.');
	}

	const primaryEntryPoint = entryPoints[0];
	const resolvedExampleTargetKinds = exampleTargetKinds ?? DEFAULT_EXAMPLE_TARGET_KINDS;
	const resolvedExampleTargetKindsWithAccessors =
		exampleTargetKindsWithAccessors ?? (resolvedExampleTargetKinds | DEFAULT_ACCESSOR_TARGET_KIND);
	const resolvedDocstringTargetKinds = docstringTargetKinds ?? resolvedExampleTargetKinds;
	const resolvedDocstringTargetKindsWithAccessors =
		docstringTargetKindsWithAccessors ?? resolvedExampleTargetKindsWithAccessors;

	return {
		API_BASE_URL: apiBaseUrl,
		API_DOCS_DIR: path.resolve(apiDocsDir ?? `api/${packageName}`),
		CHECK_EXAMPLE_GALLERY_SOURCE_BASE: checkExampleGallerySourceBase,
		CHECK_EXAMPLE_SKETCHES: Boolean(checkExampleSketches),
		DOCSTRING_TARGET_KINDS: resolvedDocstringTargetKinds,
		DOCSTRING_TARGET_KINDS_WITH_ACCESSORS: resolvedDocstringTargetKindsWithAccessors,
		ENTRY_POINT: primaryEntryPoint.path,
		ENTRY_POINTS: entryPoints,
		EXAMPLE_TARGET_KINDS: resolvedExampleTargetKinds,
		EXAMPLE_TARGET_KINDS_WITH_ACCESSORS: resolvedExampleTargetKindsWithAccessors,
		PACKAGE_LABEL: packageName,
		SOURCE_ROOTS: sourceRoots ?? sourceRootsForEntryPoints(entryPoints),
		TARGET_KINDS: targetKinds,
	};
}
