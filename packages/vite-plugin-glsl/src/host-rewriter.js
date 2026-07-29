export function rewriteHostIdentifiers(code, lookup) {
	const replaceName = (name) => lookup(name) ?? name;

	code = code.replace(/\._setUniform\s*\(\s*(['\"])(u_[A-Za-z0-9_]+)\1/g, (match, quote, name) =>
		match.replace(`${quote}${name}${quote}`, `${quote}${replaceName(name)}${quote}`)
	);
	code = code.replace(/\.getAttribLocation\s*\([^,]+,\s*(['\"])(a_[A-Za-z0-9_]+)\1\s*\)/g, (match, quote, name) =>
		match.replace(`${quote}${name}${quote}`, `${quote}${replaceName(name)}${quote}`)
	);
	code = code.replace(/(['\"])((?:u_|a_)[A-Za-z0-9_]+)\1(?=\s*:)/g, (_match, quote, name) => {
		return `${quote}${replaceName(name)}${quote}`;
	});
	code = code.replace(/(?<![\w$])((?:u_|a_)[A-Za-z0-9_]+)(?=\s*:)/g, (name) => replaceName(name));
	return code;
}
