export interface PrintableIssue {
	name: string;
	location: string;
	detail?: string;
}

export function renderIssueSection(
	title: string,
	issues: readonly PrintableIssue[],
	stream: (message: string) => void = console.log
): void {
	if (issues.length === 0) {
		return;
	}

	stream('');
	stream(`${title}: ${issues.length}`);

	for (const issue of issues) {
		stream(`- ${issue.name}`);
		stream(`  ${issue.location}`);
		if (issue.detail) {
			stream(`  ${issue.detail}`);
		}
	}
}

export function renderList(
	title: string,
	items: readonly string[],
	stream: (message: string) => void = console.error
): void {
	stream(title);
	for (const item of items) {
		stream(`  * ${item}`);
	}
}
