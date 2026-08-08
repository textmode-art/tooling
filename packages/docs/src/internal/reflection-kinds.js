import { ReflectionKind } from 'typedoc';

const REFLECTION_KIND_BY_NAME = new Map([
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

export function reflectionKindsMask(kindNames) {
	return kindNames.reduce((mask, kindName) => mask | REFLECTION_KIND_BY_NAME.get(kindName), 0);
}

export function withAccessorKind(kindNames) {
	return kindNames.includes('accessor') ? kindNames : [...kindNames, 'accessor'];
}
