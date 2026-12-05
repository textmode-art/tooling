import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * Options accepted by {@link reconcileDates}.
 */
export interface ReconcileDatesOptions {
	/** Directory containing previously published Markdown pages. */
	baseline: string;
	/** Directory containing newly generated Markdown pages to update in place. */
	target: string;
	/** Date assigned to new or modified pages in `YYYY-MM-DD` format. Defaults to today's UTC date. */
	date?: string;
}

function splitDate(markdown: string): { date: string | undefined; content: string } {
	const match = /^(---\r?\n)([\s\S]*?)(^---[ \t]*\r?\n|^---[ \t]*$)/m.exec(markdown);
	if (!match || match.index !== 0) throw new Error('Markdown page is missing YAML frontmatter.');
	let date: string | undefined;
	const fields = match[2].replace(/^lastModified:[ \t]*([^\r\n]*)\r?\n/gm, (_full, value: string) => {
		if (date !== undefined) throw new Error('Duplicate lastModified field.');
		date = value.trim().replace(/^['"]|['"]$/g, '');
		return '';
	});
	return { date, content: match[1] + fields + match[3] + markdown.slice(match[0].length) };
}

async function markdownFiles(directory: string, prefix = ''): Promise<string[]> {
	const entries = await fs.readdir(path.join(directory, prefix), { withFileTypes: true });
	const files: string[] = [];
	for (const entry of entries) {
		const relative = path.join(prefix, entry.name);
		if (entry.isDirectory()) files.push(...(await markdownFiles(directory, relative)));
		else if (entry.isFile() && entry.name.endsWith('.md')) files.push(relative);
	}
	return files.sort();
}

/**
 * Reconcile YAML `lastModified` frontmatter dates between baseline and newly generated Markdown pages.
 *
 * @param options - Baseline directory, target directory, and optional `YYYY-MM-DD` date string.
 * @returns Total number of target Markdown pages updated.
 */
export async function reconcileDates(options: ReconcileDatesOptions): Promise<number> {
	const { baseline, target, date = new Date().toISOString().slice(0, 10) } = options;
	const resolvedBaseline = path.resolve(baseline);
	const resolvedTarget = path.resolve(target);
	if (
		resolvedBaseline === resolvedTarget ||
		resolvedBaseline.startsWith(resolvedTarget + path.sep) ||
		resolvedTarget.startsWith(resolvedBaseline + path.sep)
	) {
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
	await fs.access(resolvedBaseline);
	const files = await markdownFiles(resolvedTarget);
	for (const file of files) {
		const targetPath = path.join(resolvedTarget, file);
		const current = splitDate(await fs.readFile(targetPath, 'utf8'));
		let previous: { date: string | undefined; content: string } | undefined;
		try {
			previous = splitDate(await fs.readFile(path.join(resolvedBaseline, file), 'utf8'));
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
		}
		const lastModified = previous && previous.content === current.content && previous.date ? previous.date : date;
		const output = current.content.replace(
			/^(---\r?\n)([\s\S]*?)(^---[ \t]*\r?\n|^---[ \t]*$)/m,
			(_full, opening: string, fields: string, closing: string) => {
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
