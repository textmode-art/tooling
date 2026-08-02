#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const EXPECTED_NODE_MAJOR = '24';
const EXPECTED_NODE_RANGE = '^24.0.0';

const COMMANDS = {
	check: ['format:check', 'lint', 'lint:markdown', 'typecheck', 'docs:check', 'test', 'build', 'types:verify'],
	prepack: ['build', 'types:verify'],
};

function npmInvocation() {
	if (process.env.npm_execpath) {
		return { command: process.execPath, args: [process.env.npm_execpath] };
	}

	return { command: 'npm', args: [] };
}

function runScript(script) {
	const invocation = npmInvocation();
	const result = spawnSync(invocation.command, [...invocation.args, 'run', script], {
		cwd: process.cwd(),
		stdio: 'inherit',
	});

	if (result.error) {
		console.error(`Unable to run ${script}: ${result.error.message}`);
		return 1;
	}

	if (result.signal) {
		console.error(`${script} stopped by signal ${result.signal}.`);
		return 1;
	}

	return result.status ?? 1;
}

function validateRuntimeContract() {
	const projectRoot = process.cwd();
	const nvmrcPath = path.join(projectRoot, '.nvmrc');
	const packageJsonPath = path.join(projectRoot, 'package.json');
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

	return errors.length === 0 ? 0 : 1;
}

function main(arguments_) {
	const [command] = arguments_;
	const scripts = COMMANDS[command];

	if (!scripts || arguments_.length !== 1) {
		console.error(`Usage: textmode-project <${Object.keys(COMMANDS).join('|')}>`);
		return 1;
	}

	if (command === 'check') {
		const status = validateRuntimeContract();
		if (status !== 0) {
			return status;
		}
	}

	for (const script of scripts) {
		const status = runScript(script);
		if (status !== 0) {
			return status;
		}
	}

	return 0;
}

process.exitCode = main(process.argv.slice(2));
