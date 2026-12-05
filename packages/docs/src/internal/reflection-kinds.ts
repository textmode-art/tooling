import { ReflectionKind } from 'typedoc';

/**
 * Supported TypeDoc reflection kind names configurable in `@textmode/docs`.
 */
export type ReflectionKindName =
	'class' | 'interface' | 'typeAlias' | 'enum' | 'variable' | 'function' | 'method' | 'accessor' | 'property';

/**
 * Member reflection kind names that may be rendered on dedicated API pages.
 */
export type MemberPageKind = 'method' | 'property' | 'accessor';

const REFLECTION_KIND_BY_NAME = new Map<ReflectionKindName, ReflectionKind>([
	['class', ReflectionKind.Class],
	['interface', ReflectionKind.Interface],
	['typeAlias', ReflectionKind.TypeAlias],
	['enum', ReflectionKind.Enum],
	['variable', ReflectionKind.Variable],
	['function', ReflectionKind.Function],
	['method', ReflectionKind.Method],
	['accessor', ReflectionKind.Accessor],
	['property', ReflectionKind.Property],
]);

export function reflectionKindsMask(kindNames: readonly ReflectionKindName[]): ReflectionKind {
	return kindNames.reduce<number>(
		(mask, kindName) => mask | (REFLECTION_KIND_BY_NAME.get(kindName) ?? 0),
		0
	) as ReflectionKind;
}

export function withAccessorKind(kindNames: readonly ReflectionKindName[]): ReflectionKindName[] {
	return kindNames.includes('accessor') ? [...kindNames] : [...kindNames, 'accessor'];
}
