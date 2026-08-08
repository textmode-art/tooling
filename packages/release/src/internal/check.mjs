import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

import { runEngine } from './engines.mjs';

const EXPECTED_NODE_MAJOR = '24';
const EXPECTED_NODE_RANGE = '^24.0.0';

function validateRuntimeContract(cwd) {
	const nvmrcPath = path.join(cwd, '.nvmrc');
	const packageJsonPath = path.join(cwd, 'package.json');
	const errors = [];

	if (process.versions.node.split('.')[0] !== EXPECTED_NODE_MAJOR) {
		errors.push(`Node.js ${EXPECTED_NODE_MAJOR} is required; received ${process.version}.`);
	}

	if (!fs.existsSync(nvmrcPath) || fs.readFileSync(nvmrcPath, 'utf8').trim() !== EXPECTED_NODE_MAJOR) {
		errors.push(`.nvmrc must contain ${EXPECTED_NODE_MAJOR}.`);
	}

	if (!fs.existsSync(packageJsonPath)) {
		errors.push('package.json is required.');
	} else {
		const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
		const runtime = packageJson.devEngines?.runtime;
		if (runtime?.name !== 'node' || runtime.version !== EXPECTED_NODE_RANGE || runtime.onFail !== 'error') {
			errors.push(
				`package.json devEngines.runtime must require node ${EXPECTED_NODE_RANGE} with onFail set to error.`
			);
		}

		const nodeTypes = packageJson.devDependencies?.['@types/node'];
		if (nodeTypes && !/^\^24(?:\.|$)/u.test(nodeTypes)) {
			errors.push(`@types/node must target Node.js 24; received ${nodeTypes}.`);
		}
	}

	for (const error of errors) {
		console.error(`Runtime contract error: ${error}`);
	}

	return errors.length === 0;
}

const CHECK_STEPS = [
	['@textmode/lint', 'textmode-lint', ['format:check']],
	['@textmode/lint', 'textmode-lint', ['lint']],
	['@textmode/lint', 'textmode-lint', ['lint:markdown']],
	['@textmode/tsconfig', 'textmode-types', ['check']],
	['@textmode/docs', 'textmode-docs', ['check']],
	['@textmode/build', 'textmode-build', ['test']],
	['@textmode/build', 'textmode-build', ['build']],
	['@textmode/tsconfig', 'textmode-types', ['build']],
	['@textmode/tsconfig', 'textmode-types', ['verify']],
];

const PREPACK_STEPS = [
	['@textmode/build', 'textmode-build', ['build']],
	['@textmode/tsconfig', 'textmode-types', ['build']],
	['@textmode/tsconfig', 'textmode-types', ['verify']],
];

function runSteps(steps, cwd) {
	for (const [packageName, binName, args] of steps) {
		console.log(`\n[textmode] ${binName} ${args.join(' ')}`);
		const status = runEngine(packageName, binName, args, { cwd });
		if (status !== 0) {
			return status;
		}
	}
	return 0;
}

export function runCheck({ cwd = process.cwd() } = {}) {
	if (!validateRuntimeContract(cwd)) {
		return 1;
	}
	return runSteps(CHECK_STEPS, cwd);
}

export function runPrepack({ cwd = process.cwd() } = {}) {
	return runSteps(PREPACK_STEPS, cwd);
}
