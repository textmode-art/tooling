import { ReflectionKind, type Comment, type DeclarationReflection, type Reflection } from 'typedoc';

const syntheticAccessorComments = new WeakSet<Reflection>();

function getAccessorSignatureComment(accessor: DeclarationReflection): Comment | undefined {
	return accessor.getSignature?.comment ?? accessor.setSignature?.comment;
}

/**
 * Copy signature comments onto accessor declarations so markdown overview tables render descriptions.
 */
export function normalizeAccessorComments(model: Reflection | undefined): void {
	if (!model) {
		return;
	}

	if (model.kind === ReflectionKind.Accessor && 'comment' in model && !model.comment) {
		const signatureComment = getAccessorSignatureComment(model as DeclarationReflection);
		if (signatureComment) {
			model.comment = signatureComment;
			syntheticAccessorComments.add(model);
		}
	}

	model.traverse?.((child) => {
		normalizeAccessorComments(child);
		return true;
	});
}

/**
 * Check whether a comment was copied onto an accessor by this plugin.
 */
export function hasSyntheticAccessorComment(accessor: DeclarationReflection): boolean {
	return syntheticAccessorComments.has(accessor);
}
