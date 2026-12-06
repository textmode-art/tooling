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

async function configurePlugin(root: string, options: TextmodeGlslOptions = { shaderRoots: ['src/shaders'] }) {
	const plugin = textmodeGlsl(options);
	const watched: string[] = [];

	const configResolved = plugin.configResolved as ((config: { root: string }) => void) | undefined;
	const buildStart = plugin.buildStart as
		((this: { addWatchFile: (file: string) => void }) => Promise<void>) | undefined;

	configResolved?.({ root });
	await buildStart?.call({
		addWatchFile(file) {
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

async function renderShader(plugin: Plugin, file: string): Promise<string> {
	const result = await transformFile(plugin, file);
	expect(result).toBeTruthy();
	expect(typeof result).toBe('object');
	if (!result || typeof result !== 'object' || !('code' in result)) {
		throw new Error('Expected transformed module code.');
	}
	const exportMatch = String(result.code).match(/^export default ([\s\S]*);$/);
	if (!exportMatch) {
		throw new Error('Expected a default export.');
	}
	return JSON.parse(exportMatch[1]) as string;
}

describe('textmodeGlsl', () => {
	it('defaults shaderRoots to src and rejects invalid or absolute shader roots', async () => {
		expect(() => textmodeGlsl({ shaderRoots: [] })).toThrow(/shaderRoots must be a non-empty array/);

		const { root, shaderRoot } = createProject();
		const shader = write(
			resolve(shaderRoot, 'default.frag'),
			'#version 300 es\nprecision highp float;\nvoid main() {}'
		);
		const { plugin: defaultPlugin } = await configurePlugin(root, {});
		expect(await transformFile(defaultPlugin, shader)).toMatchObject({ map: null });

		const plugin = textmodeGlsl({ shaderRoots: ['/tmp/shaders'] });
		const configResolved = plugin.configResolved as ((config: { root: string }) => void) | undefined;
		expect(() => configResolved?.({ root })).toThrow(/must be relative/);
	});

	it.each([
		[
			'frag',
			'#version 300 es\nprecision highp float;\nout vec4 fragColor;\nvoid main() { fragColor = vec4(1.0); }',
		],
		['vert', '#version 300 es\nvoid main() { gl_Position = vec4(0.0); }'],
		[
			'glsl',
			'#version 300 es\nprecision highp float;\nout vec4 fragColor;\nvoid main() { fragColor = vec4(1.0); }',
		],
	])('transforms bare .%s imports and defers resource queries', async (extension, source) => {
		const { root, shaderRoot } = createProject();
		const shader = write(resolve(shaderRoot, `shader.${extension}`), source);
		const { plugin } = await configurePlugin(root);

		expect(await transformFile(plugin, shader)).toMatchObject({ map: null });
		expect(await transform(plugin, source, `${shader}?raw`)).toBeNull();
		expect(await transform(plugin, source, `${shader}?url`)).toBeNull();
	});

	it('preserves uniforms, I/O declarations, layout qualifiers, and built-ins while obfuscating internal helpers and locals', async () => {
		const { root, shaderRoot } = createProject();
		const shader = write(
			resolve(shaderRoot, 'shader.frag'),
			[
				'#version 300 es',
				'precision highp float;',
				'#define INTERNAL_SCALE 2.0',
				'uniform sampler2D u_texture;',
				'uniform float u_amount;',
				'uniform float u_extra;',
				'uniform vec3 u_lights[4];',
				'flat in int v_faceIndex;',
				'in vec2 v_uv;',
				'layout(location = 0) out vec4 o_character;',
				'float computeLuminance(vec3 inputColor) {',
				'  float weightedSum = dot(inputColor, vec3(0.299, 0.587, 0.114));',
				'  return weightedSum * INTERNAL_SCALE;',
				'}',
				'void main() {',
				'  vec4 sampledColor = texelFetch(u_texture, ivec2(v_uv * 16.0), 0);',
				'  float lumaValue = computeLuminance(sampledColor.rgb + u_lights[v_faceIndex]);',
				'  o_character = texture(u_texture, v_uv) * lumaValue * (u_amount + u_extra);',
				'}',
			].join('\n')
		);
		const { plugin } = await configurePlugin(root);
		const output = await renderShader(plugin, shader);

		// Uniforms, I/O declarations, layout qualifiers, and WebGL2 built-ins are preserved.
		expect(output).toContain('u_texture');
		expect(output).toContain('u_amount');
		expect(output).toContain('u_extra');
		expect(output).toContain('u_lights[4]');
		expect(output).toContain('flat in int v_faceIndex');
		expect(output).toContain('in vec2 v_uv');
		expect(output).toContain('layout(location=0)out vec4 o_character;');
		expect(output).toContain('texelFetch(u_texture,');
		expect(output).toContain('texture(u_texture,v_uv)');

		// Internal helpers, locals, parameters, and defines are obfuscated.
		expect(output).not.toContain('computeLuminance');
		expect(output).not.toContain('weightedSum');
		expect(output).not.toContain('sampledColor');
		expect(output).not.toContain('lumaValue');
		expect(output).not.toContain('INTERNAL_SCALE');
	});

	it('expands nested and repeated includes once without duplicate declarations and obfuscates chunk internals', async () => {
		const { root, shaderRoot } = createProject();
		const nested = write(
			resolve(shaderRoot, 'nested.glsl'),
			'float nestedValue(float inputFactor) { float doubled = inputFactor * 2.0; return doubled; }'
		);
		const chunk = write(
			resolve(shaderRoot, 'chunk.glsl'),
			'#include "./nested.glsl"\nfloat chunkValue(float baseAmount) { return nestedValue(baseAmount); }'
		);
		const shader = write(
			resolve(shaderRoot, 'root.frag'),
			[
				'#version 300 es',
				'precision highp float;',
				'uniform float u_input;',
				'out vec4 fragColor;',
				'#include "./chunk.glsl"',
				'#include "./chunk.glsl"',
				'float localHelper(float v) { return chunkValue(v); }',
				'void main() { fragColor = vec4(localHelper(u_input)); }',
			].join('\n')
		);
		const { plugin, watched } = await configurePlugin(root);
		const output = await renderShader(plugin, shader);

		expect(output).not.toContain('#include');
		expect(output).toContain('uniform float u_input;');
		expect(output).toContain('out vec4 fragColor;');
		expect(output).not.toContain('nestedValue');
		expect(output).not.toContain('chunkValue');
		expect(output).not.toContain('inputFactor');
		expect(output).not.toContain('localHelper');
		expect(watched).toEqual(expect.arrayContaining([shader, chunk, nested]));
	});

	it('fails with ANGLE compiler diagnostics when a shader is invalid', async () => {
		const { root, shaderRoot } = createProject();
		const invalid = write(
			resolve(shaderRoot, 'broken.frag'),
			'#version 300 es\nprecision highp float;\nout vec4 fragColor;\nvoid main() { fragColor = undeclaredSymbol; }'
		);
		const { plugin } = await configurePlugin(root);

		await expect(transformFile(plugin, invalid)).rejects.toThrow(
			/Shader compilation failed[\s\S]*undeclaredSymbol/
		);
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
			write(resolve(shaderRoot, 'root.frag'), `#version 300 es\n${source}\nvoid main() {}`);
			await expect(configurePlugin(root)).rejects.toThrow(expectation);
		}

		const { root, shaderRoot } = createProject();
		write(resolve(shaderRoot, 'root.frag'), '#version 300 es\n#include "./chunk.glsl"\nvoid main() {}');
		write(resolve(shaderRoot, 'chunk.glsl'), '#include "./root.frag"');
		await expect(configurePlugin(root)).rejects.toThrow(/Include cycle detected/);
	});

	it('invalidates transitive parents and removes stale include edges', async () => {
		const { root, shaderRoot } = createProject();
		const leaf = write(resolve(shaderRoot, 'leaf.glsl'), 'float leafValue() { return 1.0; }');
		const chunk = write(resolve(shaderRoot, 'chunk.glsl'), '#include "./leaf.glsl"');
		const shader = write(
			resolve(shaderRoot, 'root.frag'),
			'#version 300 es\n#include "./chunk.glsl"\nvoid main() {}'
		);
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

		write(shader, '#version 300 es\nvoid main() {}');
		await hotUpdate({ ...context, file: shader, modules: [shaderModule] } as never);
		expect(await hotUpdate(context as never)).toEqual([leafModule, chunkModule]);
	});

	it('leaves host source files and shaders outside configured roots untouched', async () => {
		const { root, shaderRoot } = createProject();
		write(
			resolve(shaderRoot, 'inside.frag'),
			'#version 300 es\nprecision highp float;\nuniform float u_inside;\nvoid main() {}'
		);
		const { plugin } = await configurePlugin(root);

		expect(await transform(plugin, 'void main() {}', resolve(root, 'examples/example.frag'))).toBeNull();
		expect(
			await transform(
				plugin,
				"const value = { u_inside: 1 }; shader._setUniform('u_inside', 1);",
				resolve(root, 'src/index.ts')
			)
		).toBeNull();
	});
});
