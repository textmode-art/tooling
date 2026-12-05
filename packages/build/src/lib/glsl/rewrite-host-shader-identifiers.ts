/** Rewrite host uniform and attribute references using names already assigned to shaders. */
export function rewriteHostShaderIdentifiers(code: string, lookup: (name: string) => string | undefined): string {
	const replaceName = (name: string) => lookup(name) ?? name;

	code = code.replace(/\._setUniform\s*\(\s*(['"])(u_[A-Za-z0-9_]+)\1/g, (match, quote: string, name: string) =>
		match.replace(`${quote}${name}${quote}`, `${quote}${replaceName(name)}${quote}`)
	);
	code = code.replace(
		/\.getAttribLocation\s*\([^,]+,\s*(['"])(a_[A-Za-z0-9_]+)\1\s*\)/g,
		(match, quote: string, name: string) =>
			match.replace(`${quote}${name}${quote}`, `${quote}${replaceName(name)}${quote}`)
	);
	code = code.replace(/(['"])((?:u_|a_)[A-Za-z0-9_]+)\1(?=\s*:)/g, (_match, quote: string, name: string) => {
		return `${quote}${replaceName(name)}${quote}`;
	});
	code = code.replace(/(?<![\w$])((?:u_|a_)[A-Za-z0-9_]+)(?=\s*:)/g, (name: string) => replaceName(name));
	return code;
}
