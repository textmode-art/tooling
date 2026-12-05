declare module '@mapwhit/glsl-minify' {
	export class GlslMinify {
		constructor(options?: Record<string, unknown>);
		execute(source: string): Promise<{ sourceCode?: string } | undefined>;
	}
}
