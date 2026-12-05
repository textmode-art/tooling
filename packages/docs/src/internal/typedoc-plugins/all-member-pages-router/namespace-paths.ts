import { ReflectionKind, type Reflection } from 'typedoc';

export interface NamespacePathRouter {
	directories: Map<ReflectionKind, string>;
	getReflectionAlias(reflection: Reflection): string;
}

export function isProjectNamespace(reflection: Reflection): boolean {
	let ancestor = reflection.parent;
	while (ancestor && ancestor.kind === ReflectionKind.Namespace) {
		ancestor = ancestor.parent;
	}
	return ancestor?.kind === ReflectionKind.Project;
}

export function buildNamespacePath(router: NamespacePathRouter, reflection: Reflection): string {
	const stack: Reflection[] = [];
	let current: Reflection | undefined = reflection;
	while (current && current.kind === ReflectionKind.Namespace) {
		stack.unshift(current);
		current = current.parent;
	}

	const segments: Array<string | undefined> = [];
	for (const namespace of stack) {
		segments.push(router.directories.get(ReflectionKind.Namespace), router.getReflectionAlias(namespace));
	}

	return segments.join('/');
}
