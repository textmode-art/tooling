export class IncludeGraph {
	constructor() {
		/** @type {Map<string, Set<string>>} */
		this.includeParents = new Map();
		/** @type {Map<string, Set<string>>} */
		this.parentIncludes = new Map();
	}

	clear() {
		this.includeParents.clear();
		this.parentIncludes.clear();
	}

	clearParent(parent) {
		const previousIncludes = this.parentIncludes.get(parent);
		if (!previousIncludes) {
			return;
		}

		for (const includePath of previousIncludes) {
			const parents = this.includeParents.get(includePath);
			parents?.delete(parent);
			if (parents?.size === 0) {
				this.includeParents.delete(includePath);
			}
		}
		this.parentIncludes.delete(parent);
	}

	record(parent, child) {
		let children = this.parentIncludes.get(parent);
		if (!children) {
			children = new Set();
			this.parentIncludes.set(parent, children);
		}
		children.add(child);

		let parents = this.includeParents.get(child);
		if (!parents) {
			parents = new Set();
			this.includeParents.set(child, parents);
		}
		parents.add(parent);
	}

	hasParent(file) {
		return this.includeParents.has(file);
	}

	collectParents(file, out) {
		const parents = this.includeParents.get(file);
		if (!parents) {
			return;
		}

		for (const parent of parents) {
			if (out.has(parent)) {
				continue;
			}
			out.add(parent);
			this.collectParents(parent, out);
		}
	}
}
