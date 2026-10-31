import { afterEach, describe, expect, it } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { reconcileDates } from '../../src/internal/reconcile-dates.js';

const roots: string[] = [];
afterEach(async () => {
	await Promise.all(roots.splice(0).map((root) => fs.rm(root, { recursive: true, force: true })));
});

describe('published API dates', () => {
	it('preserves unchanged dates and updates changed, new, and undated pages', async () => {
		const root = await fs.mkdtemp(path.join(os.tmpdir(), 'docs-dates-'));
		roots.push(root);
		const baseline = path.join(root, 'before');
		const target = path.join(root, 'after');
		await Promise.all([fs.mkdir(baseline), fs.mkdir(target)]);
		const page = (body: string, date = '') =>
			`---\ntitle: Example\n${date ? `lastModified: ${date}\n` : ''}---\n\n${body}\n`;
		for (const [name, body, date] of [
			['same', 'same', '2026-01-01'],
			['changed', 'old', '2026-01-02'],
			['undated', 'same', ''],
			['deleted', 'old', '2026-01-03'],
		])
			await fs.writeFile(path.join(baseline, `${name}.md`), page(body, date));
		for (const [name, body] of [
			['same', 'same'],
			['changed', 'new'],
			['undated', 'same'],
			['new', 'new'],
		]) {
			await fs.writeFile(path.join(target, `${name}.md`), page(body, '2025-01-01'));
		}
		await reconcileDates({ baseline, target, date: '2026-10-31' });
		expect(await fs.readFile(path.join(target, 'same.md'), 'utf8')).toContain('lastModified: 2026-01-01');
		for (const name of ['changed', 'undated', 'new']) {
			expect(await fs.readFile(path.join(target, `${name}.md`), 'utf8')).toContain('lastModified: 2026-10-31');
		}
		const before = await fs.readFile(path.join(target, 'same.md'), 'utf8');
		await reconcileDates({ baseline, target, date: '2026-11-01' });
		expect(await fs.readFile(path.join(target, 'same.md'), 'utf8')).toBe(before);
		expect(await fs.readdir(target)).not.toContain('deleted.md');
	});

	it('updates only pages whose descriptions, signatures, or examples change', async () => {
		const root = await fs.mkdtemp(path.join(os.tmpdir(), 'docs-content-'));
		roots.push(root);
		const baseline = path.join(root, 'before');
		const target = path.join(root, 'after');
		await Promise.all([fs.mkdir(baseline), fs.mkdir(target)]);
		const page = (description: string, signature: string, example: string) =>
			`---\ndescription: ${description}\nlastModified: 2026-01-01\n---\n\n${signature}\n\n${example}\n`;
		const original = page('old description', 'point(x)', 'example A');
		for (const name of ['description', 'signature', 'example', 'same']) {
			await fs.writeFile(path.join(baseline, `${name}.md`), original);
		}
		for (const [name, content] of [
			['description', page('new description', 'point(x)', 'example A')],
			['signature', page('old description', 'point(x, y)', 'example A')],
			['example', page('old description', 'point(x)', 'example B')],
			['same', original],
		])
			await fs.writeFile(path.join(target, `${name}.md`), content);
		await reconcileDates({ baseline, target, date: '2026-10-31' });
		for (const name of ['description', 'signature', 'example']) {
			expect(await fs.readFile(path.join(target, `${name}.md`), 'utf8')).toContain('lastModified: 2026-10-31');
		}
		expect(await fs.readFile(path.join(target, 'same.md'), 'utf8')).toContain('lastModified: 2026-01-01');
	});
});
