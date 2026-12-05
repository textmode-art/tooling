import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { createRequire } from 'node:module';

import { ProjectError, type ResolvedTypeScriptProject } from './project.js';

type CompilerLocation = Pick<ResolvedTypeScriptProject, 'root' | 'manifestPath'>;

/**
 * Effective TypeScript configuration returned by `tsc --showConfig`.
 */
export interface EffectiveTypeScriptConfig {
	/** Resolved compiler options. */
	compilerOptions?: Record<string, unknown>;
	/** Resolved source files claimed by the project. */
	files?: string[];
}

function resolveProjectCompiler(project: CompilerLocation): string {
	try {
		const require = createRequire(project.manifestPath);
		return require.resolve('typescript/bin/tsc');
	} catch (error) {
		throw new ProjectError(`Could not resolve TypeScript from ${project.root}.`, { cause: error });
	}
}

/** Run the compiler installed in the consumer project, including when the working directory is temporary. */
export function runTypeScript(
	project: CompilerLocation,
	args: string[],
	{ capture = false }: { capture?: boolean } = {}
): SpawnSyncReturns<string> {
	const result = spawnSync(process.execPath, [resolveProjectCompiler(project), ...args], {
		cwd: project.root,
		encoding: 'utf8',
		stdio: capture ? 'pipe' : 'inherit',
	});
	if (result.error) {
		throw new ProjectError(`Could not start TypeScript: ${result.error.message}`, { cause: result.error });
	}
	return result;
}

/**
 * Run `tsc --showConfig` to obtain the effective TypeScript configuration for a project.
 *
 * @param project - Resolved project metadata.
 * @returns Parsed JSON output from `tsc --showConfig`.
 */
export function readEffectiveConfig(project: ResolvedTypeScriptProject): EffectiveTypeScriptConfig {
	const result = runTypeScript(project, ['--showConfig', '-p', project.configPath], { capture: true });
	if (result.status !== 0) {
		throw new ProjectError(
			result.stderr.trim() || result.stdout.trim() || 'TypeScript could not resolve the config.'
		);
	}
	try {
		return JSON.parse(result.stdout) as EffectiveTypeScriptConfig;
	} catch (error) {
		throw new ProjectError('TypeScript returned invalid JSON from --showConfig.', { cause: error });
	}
}
