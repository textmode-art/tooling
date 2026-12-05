/**
 * Shared build, development server, testing, and GLSL shader pipeline tooling for the `textmode.js` ecosystem.
 *
 * @packageDocumentation
 */

export { defineTextmodeLibrary, type TextmodeLibraryOptions } from './lib/vite-config.js';
export {
	defineTextmodeProject,
	type TextmodeProjectOptions,
	type TextmodeWorkspaceProject,
} from './lib/vitest-config.js';
export { textmodeGlsl, type TextmodeGlslHostIdentifiersOptions, type TextmodeGlslOptions } from './lib/glsl/plugin.js';
