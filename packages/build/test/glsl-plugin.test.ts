import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';

import type { Plugin } from 'vite';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { textmodeGlsl, type TextmodeGlslOptions } from '../src/index.js';

const temporaryRoots: string[] = [];

afterEach(() => {
	while (temporaryRoots.length > 0) {
		rmSync(temporaryRoots.pop()!, { force: true, recursive: true });
	}
});

function createProject() {
	const root = mkdtempSync(resolve(tmpdir(), 'textmode-glsl-'));
	const shaderRoot = resolve(root, 'src/shaders');
	mkdirSync(shaderRoot, { recursive: true });
	temporaryRoots.push(root);
	return { root, shaderRoot };
}

function write(filePath: string, contents: string): string {
	mkdirSync(dirname(filePath), { recursive: true });
	writeFileSync(filePath, contents);
	return filePath;
}

async function configurePlugin(root: string, options: Partial<TextmodeGlslOptions> = {}) {
	const plugin = textmodeGlsl({
		shaderRoots: ['src/shaders'],
		...options,
	});
	const watched: string[] = [];

	const configResolved = plugin.configResolved as ((config: { root: string }) => void) | undefined;
	const buildStart = plugin.buildStart as
		((this: { addWatchFile: (file: string) => void }) => Promise<void>) | undefined;

	configResolved?.({ root });
	await buildStart?.call({
		addWatchFile(file: string) {
			watched.push(file);
		},
	});
	return { plugin, watched };
}

function getHook<K extends keyof Plugin>(plugin: Plugin, hookName: K): (...args: never[]) => unknown {
	const hook = plugin[hookName];
	expect(typeof hook).toBe('function');
	if (typeof hook !== 'function') {
		throw new Error(`Expected ${String(hookName)} to be a function.`);
	}
	return hook as (...args: never[]) => unknown;
}

async function transform(plugin: Plugin, code: string, id: string): Promise<unknown> {
	const hook = getHook(plugin, 'transform');
	return hook.call({ addWatchFile: vi.fn() }, code as never, id as never);
}

async function transformFile(plugin: Plugin, file: string): Promise<unknown> {
	return transform(plugin, readFileSync(file, 'utf8'), file);
}

async function moduleCode(plugin: Plugin, file: string): Promise<string> {
	const result = await transformFile(plugin, file);
	expect(result).toBeTruthy();
	expect(typeof result).toBe('object');
	if (!result || typeof result !== 'object' || !('code' in result)) {
		throw new Error('Expected transformed module code.');
	}
	return String(result.code);
}

async function renderShader(plugin: Plugin, file: string): Promise<string> {
	const code = await moduleCode(plugin, file);
	const imports = Array.from(code.matchAll(/^import\s+(\w+)\s+from\s+(['"])([^'"]+)\2;/gm));
	const bindings = new Map<string, string>();

	for (const [, name, , specifier] of imports) {
		bindings.set(name, await renderShader(plugin, resolve(dirname(file), specifier)));
	}

	const exportMatch = code.match(/export default ([\s\S]*);$/);
	if (!exportMatch) {
		throw new Error('Expected a default export.');
	}
	return Function(...bindings.keys(), `return ${exportMatch[1]};`)(...bindings.values()) as string;
}

describe('textmodeGlsl', () => {
	it('requires explicit, project-relative shader roots', () => {
		expect(() => textmodeGlsl({ shaderRoots: [] })).toThrow(/shaderRoots must be a non-empty array/);

		const { root } = createProject();
		const plugin = textmodeGlsl({ shaderRoots: ['/tmp/shaders'] });
		const configResolved = plugin.configResolved as ((config: { root: string }) => void) | undefined;
		expect(() => configResolved?.({ root })).toThrow(/must be relative/);
	});

	it.each(['frag', 'vert', 'glsl'])('transforms bare .%s imports and defers resource queries', async (extension) => {
		const { root, shaderRoot } = createProject();
		const shader = write(
			resolve(shaderRoot, `shader.${extension}`),
			'#version 300 es\nvoid main() { gl_Position = vec4(0.0); }'
		);
		const { plugin } = await configurePlugin(root);

		expect(await transformFile(plugin, shader)).toMatchObject({ map: null });
		expect(await transform(plugin, readFileSync(shader, 'utf8'), `${shader}?raw`)).toBeNull();
		expect(await transform(plugin, readFileSync(shader, 'utf8'), `${shader}?url`)).toBeNull();
	});

	it('preserves built-ins and consumer shader ABI while coordinating private host identifiers', async () => {
		const { root, shaderRoot } = createProject();
		const shader = write(
			resolve(shaderRoot, 'shader.frag'),
			[
				'#version 300 es',
				'uniform sampler2D u_texture;',
				'uniform float u_privateAmount;',
				'in vec2 v_uv;',
				'out vec4 fragColor;',
				'void main() { fragColor = texture(u_texture, v_uv) * u_privateAmount; }',
			].join('\n')
		);
		const { plugin } = await configurePlugin(root, {
			publicSymbols: ['u_texture', 'v_uv', 'fragColor'],
			hostIdentifiers: { sourceRoots: ['src'] },
		});
		const output = await renderShader(plugin, shader);
		const hostFile = resolve(root, 'src/index.ts');
		const hostSource =
			"const uniforms = { u_privateAmount: 1, u_unrelated: 2 }; shader._setUniform('u_privateAmount', 1);";
		const hostResult = await transform(plugin, hostSource, hostFile);
		const hostCode =
			hostResult && typeof hostResult === 'object' && 'code' in hostResult ? String(hostResult.code) : hostSource;
		const privateName = output.match(/uniform float (U[0-9A-Za-z]+);/)?.[1];

		expect(output).toContain('uniform sampler2D u_texture');
		expect(output).toContain('in vec2 v_uv');
		expect(output).toContain('out vec4 fragColor');
		expect(output).toContain('texture(u_texture,v_uv)');
		expect(privateName).toBeTruthy();
		expect(hostCode).toContain(`${privateName}: 1`);
		expect(hostCode).toContain(`_setUniform('${privateName}', 1)`);
		expect(hostCode).toContain('u_unrelated: 2');
	});

	it('produces the same mapping regardless of transform order', async () => {
		const { root, shaderRoot } = createProject();
		const first = write(
			resolve(shaderRoot, 'first.frag'),
			'uniform float u_zebra;\nout vec4 fragColor;\nvoid main() { fragColor = vec4(u_zebra); }'
		);
		const second = write(
			resolve(shaderRoot, 'second.vert'),
			'in vec2 a_alpha;\nuniform float u_alpha;\nvoid main() { gl_Position = vec4(a_alpha * u_alpha, 0.0, 1.0); }'
		);
		const one = await configurePlugin(root, { publicSymbols: ['fragColor'] });
		const two = await configurePlugin(root, { publicSymbols: ['fragColor'] });

		const firstThenSecond = [await renderShader(one.plugin, first), await renderShader(one.plugin, second)];
		const secondThenFirst = [await renderShader(two.plugin, second), await renderShader(two.plugin, first)];

		expect(firstThenSecond[0]).toBe(secondThenFirst[1]);
		expect(firstThenSecond[1]).toBe(secondThenFirst[0]);
	});

	it('composes nested and repeated includes as watched module imports without duplicate declarations', async () => {
		const { root, shaderRoot } = createProject();
		const nested = write(resolve(shaderRoot, 'nested.glsl'), 'float nestedValue() { return 1.0; }');
		const chunk = write(
			resolve(shaderRoot, 'chunk.glsl'),
			'#include "./nested.glsl"\nfloat chunkValue() { return nestedValue(); }'
		);
		const shader = write(
			resolve(shaderRoot, 'root.frag'),
			[
				'out vec4 fragColor;',
				'#include "./chunk.glsl"',
				'#include "./chunk.glsl"',
				'void main() { fragColor = vec4(chunkValue()); }',
			].join('\n')
		);
		const { plugin, watched } = await configurePlugin(root, { publicSymbols: ['fragColor'] });
		const code = await moduleCode(plugin, shader);
		const output = await renderShader(plugin, shader);

		expect(code.match(/import __tmGlslChunk0/g)).toHaveLength(1);
		expect(code.match(/__tmGlslChunk0/g)).toHaveLength(2);
		expect(output).not.toContain('#include');
		expect(output.match(/float chunkValue\(/g)).toHaveLength(1);
		expect(watched).toEqual(expect.arrayContaining([shader, chunk, nested]));
	});

	it('rejects missing, cyclic, invalid, and escaping includes', async () => {
		const cases: Array<[string, RegExp]> = [
			['#include "./missing.glsl"', /Missing include/],
			['#include "./data.txt"', /Expected \.glsl, \.vert, or \.frag/],
			['#include "../outside.glsl"', /outside the configured include roots/],
			['#include "https://example.com/chunk.glsl"', /Includes must be relative files/],
		];

		for (const [source, expectation] of cases) {
			const { root, shaderRoot } = createProject();
			write(resolve(root, 'src/outside.glsl'), 'float outsideValue = 1.0;');
			write(resolve(shaderRoot, 'root.frag'), `${source}\nvoid main() {}`);
			await expect(configurePlugin(root)).rejects.toThrow(expectation);
		}

		const { root, shaderRoot } = createProject();
		write(resolve(shaderRoot, 'root.frag'), '#include "./chunk.glsl"\nvoid main() {}');
		write(resolve(shaderRoot, 'chunk.glsl'), '#include "./root.frag"');
		await expect(configurePlugin(root)).rejects.toThrow(/Include cycle detected/);
	});

	it('invalidates transitive parents and removes stale include edges', async () => {
		const { root, shaderRoot } = createProject();
		const leaf = write(resolve(shaderRoot, 'leaf.glsl'), 'float leafValue() { return 1.0; }');
		const chunk = write(resolve(shaderRoot, 'chunk.glsl'), '#include "./leaf.glsl"');
		const shader = write(resolve(shaderRoot, 'root.frag'), '#include "./chunk.glsl"\nvoid main() {}');
		const { plugin } = await configurePlugin(root);
		const leafModule = { id: leaf };
		const chunkModule = { id: chunk };
		const shaderModule = { id: shader };
		const modules = new Map([
			[chunk, chunkModule],
			[shader, shaderModule],
		]);
		const hotUpdate = getHook(plugin, 'handleHotUpdate');
		const context = {
			file: leaf,
			modules: [leafModule],
			server: { moduleGraph: { getModuleById: (id: string) => modules.get(id) } },
		};

		expect(await hotUpdate(context as never)).toEqual([leafModule, chunkModule, shaderModule]);

		write(shader, 'void main() {}');
		await hotUpdate({ ...context, file: shader, modules: [shaderModule] } as never);
		expect(await hotUpdate(context as never)).toEqual([leafModule, chunkModule]);
	});

	it('leaves shaders and host code outside configured roots untouched', async () => {
		const { root, shaderRoot } = createProject();
		write(resolve(shaderRoot, 'inside.frag'), 'uniform float u_inside;\nvoid main() {}');
		const { plugin } = await configurePlugin(root, { hostIdentifiers: { sourceRoots: ['src/host'] } });

		expect(await transform(plugin, 'void main() {}', resolve(root, 'examples/example.frag'))).toBeNull();
		expect(await transform(plugin, 'const value = { u_inside: 1 };', resolve(root, 'src/other.ts'))).toBeNull();
	});
});
