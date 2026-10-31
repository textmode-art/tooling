import fs from 'node:fs/promises';
import path from 'node:path';

// Work on the YAML block as text so other fields and the page body stay byte-for-byte intact.
function splitDate(markdown) {
	const match = /^(---\r?\n)([\s\S]*?)(^---[ \t]*\r?\n|^---[ \t]*$)/m.exec(markdown);
	if (!match || match.index !== 0) throw new Error('Markdown page is missing YAML frontmatter.');
	let date;
	const fields = match[2].replace(/^lastModified:[ \t]*([^\r\n]*)\r?\n/gm, (_, value) => {
		if (date !== undefined) throw new Error('Duplicate lastModified field.');
		date = value.trim().replace(/^['"]|['"]$/g, '');
		return '';
	});
	return { date, content: match[1] + fields + match[3] + markdown.slice(match[0].length) };
}

async function markdownFiles(directory, prefix = '') {
	const entries = await fs.readdir(path.join(directory, prefix), { withFileTypes: true });
	const files = [];
	for (const entry of entries) {
		const relative = path.join(prefix, entry.name);
		if (entry.isDirectory()) files.push(...(await markdownFiles(directory, relative)));
		else if (entry.isFile() && entry.name.endsWith('.md')) files.push(relative);
	}
	return files.sort();
}

export async function reconcileDates({ baseline, target, date = new Date().toISOString().slice(0, 10) }) {
	baseline = path.resolve(baseline);
	target = path.resolve(target);
	if (baseline === target || baseline.startsWith(target + path.sep) || target.startsWith(baseline + path.sep)) {
		throw new Error('Baseline and target must be separate directories.');
	}
	const timestamp = Date.parse(`${date}T00:00:00Z`);
	if (
		!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
		Number.isNaN(timestamp) ||
		new Date(timestamp).toISOString().slice(0, 10) !== date
	) {
		throw new Error('Date must be in YYYY-MM-DD format.');
	}
	await fs.access(baseline);
	const files = await markdownFiles(target);
	for (const file of files) {
		const targetPath = path.join(target, file);
		const current = splitDate(await fs.readFile(targetPath, 'utf8'));
		let previous;
		try {
			previous = splitDate(await fs.readFile(path.join(baseline, file), 'utf8'));
		} catch (error) {
			if (error.code !== 'ENOENT') throw error;
		}
		const lastModified = previous && previous.content === current.content && previous.date ? previous.date : date;
		const output = current.content.replace(
			/^(---\r?\n)([\s\S]*?)(^---[ \t]*\r?\n|^---[ \t]*$)/m,
			(_, opening, fields, closing) => {
				const marker = /^(?:hasConstructor|isInterface):/m.exec(fields);
				const position = marker ? marker.index : fields.length;
				const newline = opening.endsWith('\r\n') ? '\r\n' : '\n';
				return (
					opening +
					fields.slice(0, position) +
					`lastModified: ${lastModified}${newline}` +
					fields.slice(position) +
					closing
				);
			}
		);
		await fs.writeFile(targetPath, output);
	}
	return files.length;
}
