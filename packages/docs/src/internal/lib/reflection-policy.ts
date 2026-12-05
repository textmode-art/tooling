import path from 'node:path';

import { ReflectionKind, type Comment, type ProjectReflection, type Reflection, type SourceReference } from 'typedoc';

export interface RelevantComment {
	comment: Comment;
	source: SourceReference | undefined;
}

export interface PrimaryLocation {
	file: string;
	line: number;
	column: number;
	printable: string;
}

export function isIncludedReflection(reflection: Reflection, targetKinds: ReflectionKind): boolean {
	if (!reflection.kindOf(targetKinds)) {
		return false;
	}

	if (reflection.flags.isPrivate || reflection.flags.isProtected || reflection.flags.isInherited) {
		return false;
	}

	for (let current: Reflection | undefined = reflection; current && !current.isProject(); current = current.parent) {
		if (current.name.startsWith('_')) {
			return false;
		}
	}

	return true;
}

export function getIncludedReflections(project: ProjectReflection, targetKinds: ReflectionKind): Reflection[] {
	return project
		.getReflectionsByKind(targetKinds)
		.filter((reflection) => isIncludedReflection(reflection, targetKinds));
}

export function shouldProcessEntryPointReflection(
	entryPoint: { namespaceExportsOnly?: boolean },
	reflection: Reflection
): boolean {
	return !entryPoint.namespaceExportsOnly || reflection.kind === ReflectionKind.Namespace;
}

export function getRelevantComments(reflection: Reflection): RelevantComment[] {
	const comments: RelevantComment[] = [];

	if (reflection.comment) {
		comments.push({
			comment: reflection.comment,
			source: reflection.isDeclaration() ? reflection.sources?.[0] : undefined,
		});
	}

	if (!reflection.isDeclaration()) {
		return comments;
	}

	for (const signature of reflection.signatures ?? []) {
		if (signature.comment) {
			comments.push({ comment: signature.comment, source: signature.sources?.[0] ?? reflection.sources?.[0] });
		}
	}

	if (reflection.getSignature?.comment) {
		comments.push({
			comment: reflection.getSignature.comment,
			source: reflection.getSignature.sources?.[0] ?? reflection.sources?.[0],
		});
	}

	if (reflection.setSignature?.comment) {
		comments.push({
			comment: reflection.setSignature.comment,
			source: reflection.setSignature.sources?.[0] ?? reflection.sources?.[0],
		});
	}

	return comments;
}

export function getSourceCandidates(reflection: Reflection): SourceReference[] {
	if (!reflection.isDeclaration()) {
		return [];
	}

	return [
		...(reflection.sources ?? []),
		...(reflection.signatures ?? []).flatMap((signature) => signature.sources ?? []),
		...(reflection.getSignature?.sources ?? []),
		...(reflection.setSignature?.sources ?? []),
	];
}

export function getPrimaryLocation(reflection: Reflection): PrimaryLocation {
	const [source] = getSourceCandidates(reflection);

	if (!source) {
		return {
			file: path.resolve('<unknown>'),
			line: 1,
			column: 1,
			printable: '<unknown>:1:1',
		};
	}

	const file = source.fullFileName || path.resolve(source.fileName);
	const line = source.line || 1;
	const column = (source.character ?? 0) + 1;

	return {
		file,
		line,
		column,
		printable: `${file}:${line}:${column}`,
	};
}

export function sourceIsInRoots(
	source: Pick<SourceReference, 'fullFileName'> | undefined,
	sourceRoots: readonly string[]
): boolean {
	if (!source?.fullFileName) {
		return false;
	}

	return sourceRoots.some((root) => {
		const relative = path.relative(root, source.fullFileName);
		return (
			relative === '' ||
			(relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative))
		);
	});
}
