import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

import { afterEach, expect, it, vi } from 'vitest';

vi.mock('@mapwhit/glsl-minify', () => ({
	GlslMinify: class {
		async execute() {
			throw new Error('synthetic minifier failure');
		}
	},
}));

import { textmodeGlsl } from '../src/index.js';

let root: string | undefined;

afterEach(() => {
	vi.restoreAllMocks();
	if (root) {
		rmSync(root, { force: true, recursive: true });
	}
});

it('falls back to coordinated source when minification fails', async () => {
	root = mkdtempSync(resolve(tmpdir(), 'textmode-glsl-fallback-'));
	const shaderRoot = resolve(root, 'src/shaders');
	const shaderPath = resolve(shaderRoot, 'shader.frag');
	mkdirSync(shaderRoot, { recursive: true });
	writeFileSync(shaderPath, 'uniform float u_private;\nvoid main() { gl_FragDepth = u_private; }');
	const plugin = textmodeGlsl({ shaderRoots: ['src/shaders'] });
	const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);

	const configResolved = plugin.configResolved as ((config: { root: string }) => void) | undefined;
	const buildStart = plugin.buildStart as
		((this: { addWatchFile: ReturnType<typeof vi.fn> }) => Promise<void>) | undefined;
	const transformHook = plugin.transform as
		| ((
				this: { addWatchFile: ReturnType<typeof vi.fn> },
				code: string,
				id: string
		  ) => Promise<{ code: string } | null>)
		| undefined;

	configResolved?.({ root });
	await buildStart?.call({ addWatchFile: vi.fn() });
	const result = await transformHook?.call(
		{ addWatchFile: vi.fn() },
		'uniform float u_private;\nvoid main() { gl_FragDepth = u_private; }',
		shaderPath
	);
	const code = result && typeof result === 'object' && 'code' in result ? String(result.code) : '';

	expect(code).toContain('uniform float U0;');
	expect(code).toContain('gl_FragDepth = U0;');
	expect(error).toHaveBeenCalledWith('[GLSL] Minify failed for', shaderPath, expect.any(Error));
});
