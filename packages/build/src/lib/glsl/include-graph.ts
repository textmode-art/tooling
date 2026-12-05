export class IncludeGraph {
	private readonly includeParents = new Map<string, Set<string>>();
	private readonly parentIncludes = new Map<string, Set<string>>();

	clear(): void {
		this.includeParents.clear();
		this.parentIncludes.clear();
	}

	clearParent(parent: string): void {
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

	record(parent: string, child: string): void {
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

	hasParent(file: string): boolean {
		return this.includeParents.has(file);
	}

	collectParents(file: string, out: Set<string>): void {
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
