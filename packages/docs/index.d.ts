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
	checkSketches?: boolean;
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
	checks?: DocsChecks;
	examples?: false | ExamplesPolicy;
	typedoc?: Record<string, unknown>;
}

export declare function defineDocs<const T extends TextmodeDocsConfig>(config: T): T;
