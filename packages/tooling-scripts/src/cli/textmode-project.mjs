#!/usr/bin/env node

import { spawnSync } from 'node:child_process';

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

function main(arguments_) {
	const [command] = arguments_;
	const scripts = COMMANDS[command];

	if (!scripts || arguments_.length !== 1) {
		console.error(`Usage: textmode-project <${Object.keys(COMMANDS).join('|')}>`);
		return 1;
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
