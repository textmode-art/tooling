export class IdentifierObfuscator {
	private readonly map = new Map<string, string>();
	private uniformCounter = 0;
	private attributeCounter = 0;
	private readonly preservedSymbols: Set<string>;

	constructor(preservedSymbols: Iterable<string>) {
		this.preservedSymbols = new Set(preservedSymbols);
	}

	seed(names: Iterable<string>): void {
		for (const name of [...new Set(names)].sort()) {
			this.get(name);
		}
	}

	get(name: string): string {
		if (this.preservedSymbols.has(name)) {
			return name;
		}

		const existing = this.map.get(name);
		if (existing) {
			return existing;
		}

		const value = this.nextName(name);
		this.map.set(name, value);
		return value;
	}

	lookup(name: string): string | undefined {
		return this.preservedSymbols.has(name) ? name : this.map.get(name);
	}

	private nextName(originalName: string): string {
		const alphabet = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
		const isAttribute = originalName.startsWith('a_');
		const prefix = isAttribute ? 'A' : 'U';
		let counter = isAttribute ? this.attributeCounter++ : this.uniformCounter++;
		let output = '';

		do {
			output = alphabet[counter % alphabet.length] + output;
			counter = Math.floor(counter / alphabet.length) - 1;
		} while (counter >= 0);

		return `${prefix}${output}`;
	}
}

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, (character) => `\\${character}`);
}

export function replaceIdentifiers(source: string, mapping: ReadonlyMap<string, string>): string {
	let output = source;
	for (const [from, to] of mapping) {
		output = output.replace(new RegExp(`\\b${escapeRegExp(from)}\\b`, 'g'), to);
	}
	return output;
}

export function findGLSLHostIdentifiers(code: string): string[] {
	const identifiers = new Set<string>();
	const uniformPattern =
		/\buniform\s+(?:(?:lowp|mediump|highp)\s+)?[A-Za-z0-9_]+(?:\s*\[[^\]]*\])?\s+([A-Za-z_][A-Za-z0-9_]*)/g;
	const attributePattern =
		/\b(?:in|attribute)\s+(?:(?:lowp|mediump|highp)\s+)?[A-Za-z0-9_]+(?:\s*\[[^\]]*\])?\s+([A-Za-z_][A-Za-z0-9_]*)/g;
	let match: RegExpExecArray | null;

	while ((match = uniformPattern.exec(code))) {
		if (match[1].startsWith('u_')) {
			identifiers.add(match[1]);
		}
	}
	while ((match = attributePattern.exec(code))) {
		if (match[1].startsWith('a_')) {
			identifiers.add(match[1]);
		}
	}
	return [...identifiers];
}

export function buildIdentifierMapping(code: string, obfuscator: IdentifierObfuscator): Map<string, string> {
	const identifiers = findGLSLHostIdentifiers(code);
	obfuscator.seed(identifiers);
	return new Map(identifiers.map((name) => [name, obfuscator.get(name)]));
}

export function findGLSLDeclaredSymbols(code: string): string[] {
	const symbols = new Set<string>();
	const declarationPattern =
		/^[ \t]*(?:layout\s*\([^)]*\)\s*)?(?:uniform|in|out|attribute)\s+(?:(?:lowp|mediump|highp)\s+)?[A-Za-z0-9_]+(?:\s*\[[^\]]*\])?\s+([A-Za-z_][A-Za-z0-9_]*)(?:\s*\[[^\]]*\])?/gm;
	const constPattern =
		/^[ \t]*const\s+(?:(?:lowp|mediump|highp)\s+)?[A-Za-z0-9_]+(?:\s*\[[^\]]*\])?\s+([A-Za-z_][A-Za-z0-9_]*)/gm;
	const functionPattern =
		/^[ \t]*(?:void|bool|int|uint|float|double|[biu]?vec[234]|mat[234](?:x[234])?)\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(/gm;
	let match: RegExpExecArray | null;

	while ((match = declarationPattern.exec(code))) {
		symbols.add(match[1]);
	}
	while ((match = constPattern.exec(code))) {
		symbols.add(match[1]);
	}
	while ((match = functionPattern.exec(code))) {
		symbols.add(match[1]);
	}
	return [...symbols];
}
