export type ReflectionKindName =
	'class' | 'interface' | 'typeAlias' | 'enum' | 'variable' | 'function' | 'method' | 'accessor' | 'property';

export type MemberPageKind = 'method' | 'property' | 'accessor';

export interface LinkEntryPoint {
	path: string;
	tsconfig?: string;
	namespaceExportsOnly?: boolean;
}

export interface DocsChecks {
	apiLinks?: ReflectionKindName[];
	docstrings?: ReflectionKindName[];
	examples?: ReflectionKindName[];
}

export interface ExamplesPolicy {
	forbidGallerySourceBase?: boolean;
}

export interface TextmodeDocsConfig {
	entryPoints?: string[];
	linkEntryPoints?: LinkEntryPoint[];
	sourceRoots?: string[];
	outputDir?: string;
	apiBaseUrl?: string;
	tsconfig?: string;
	memberPageKinds?: MemberPageKind[];
	stripApiSelfLinks?: 'minimal' | 'full';
	editLink?: boolean;
	checks?: DocsChecks;
	examples?: false | ExamplesPolicy;
	typedoc?: Record<string, unknown>;
}

export declare function defineDocs<const T extends TextmodeDocsConfig>(config: T): T;

export interface ExampleQualityResult {
	lineCount: number;
	issues: string[];
	review: string[];
	recognizedDefaults: string[];
}

export interface ExampleSourceAnalysis extends ExampleQualityResult {
	labelDeclaration: { end: number; layer: string; instance: string } | null;
}

export declare function displayedRowLength(value: string, markup?: boolean): number;
export declare const exampleLabelSchema: Readonly<{
	rowLimit: number;
	dividerLength: number;
	panelColor: string;
	palette: Readonly<Record<string, string>>;
}>;
export declare function analyzeExampleSource(
	content: string,
	options?: { title?: string; fileName?: string }
): ExampleSourceAnalysis;
export declare function validateExamplesManifest(
	manifest: unknown,
	options: { projectRoot: string; examplesDir?: string; examplesManifest?: string; sourceDir?: string }
): string[];
