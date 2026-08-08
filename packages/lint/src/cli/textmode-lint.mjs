#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { runEngine } from '../internal/engines.mjs';

const PACKAGE_JSON = JSON.parse(fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const COMMANDS = new Set(['lint', 'format', 'format:check', 'lint:markdown', 'check']);

function printGeneralHelp() {
	console.log(`@textmode/lint ${PACKAGE_JSON.version}`);
	console.log('');
	console.log('Usage: textmode-lint <command> [options] [targets...]');
	console.log('');
	console.log('Commands:');
	console.log('  lint [targets...]             Run ESLint (default target: .)');
	console.log('  format [targets...]           Format files with Prettier in place (default target: .)');
	console.log('  format:check [targets...]     Check files with Prettier (default target: .)');
	console.log('  lint:markdown [--fix]         Lint Markdown with markdownlint-cli2');
	console.log('  check                         Run format:check, lint, and lint:markdown in order');
	console.log('');
	console.log('Common options:');
	console.log('  --cwd <directory>             Directory to run the engine in');
	console.log('  --help, -h                    Show help');
	console.log('  --version, -v                 Show version');
	console.log('');
	console.log('Every argument after the command is forwarded to the underlying engine.');
}

function printCommandHelp(command) {
	const usage = {
		lint: 'textmode-lint lint [targets...]',
		format: 'textmode-lint format [targets...]',
		'format:check': 'textmode-lint format:check [targets...]',
		'lint:markdown': 'textmode-lint lint:markdown [--fix]',
		check: 'textmode-lint check',
	};
	console.log(`Usage: ${usage[command]}`);
}

function parseArgv(argv) {
	const values = { cwd: undefined, help: false, version: false };
	const rest = [];

	for (let index = 0; index < argv.length; index += 1) {
		const arg = argv[index];
		if (arg === '--cwd') {
			if (index + 1 >= argv.length || argv[index + 1].startsWith('-')) {
				throw new Error('--cwd requires a directory value.');
			}
			values.cwd = argv[index + 1];
			index += 1;
			continue;
		}
		if (arg === '--help' || arg === '-h') {
			values.help = true;
			continue;
		}
		if (arg === '--version' || arg === '-v') {
			values.version = true;
			continue;
		}
		rest.push(arg);
	}

	const [command, ...forwarded] = rest;
	if (command !== undefined && !COMMANDS.has(command)) {
		throw new Error(`Unknown command "${command}".`);
	}
	if (command === 'check' && forwarded.length > 0) {
		throw new Error('The check command does not accept arguments.');
	}

	return { command, forwarded, values };
}

function engineFor(command) {
	if (command === 'lint') return 'eslint';
	if (command === 'format' || command === 'format:check') return 'prettier';
	return 'markdownlint-cli2';
}

function prettierBaseArgs(cwd, check) {
	const args = [check ? '--check' : '--write', '--config', path.join(PACKAGE_ROOT, 'prettier.json')];
	if (!fs.existsSync(path.join(cwd, '.prettierignore'))) {
		args.push('--ignore-path', path.join(PACKAGE_ROOT, '.prettierignore'));
	}
	args.push('--ignore-unknown');
	return args;
}

function commandArgs(command, forwarded, cwd) {
	switch (command) {
		case 'lint':
			return forwarded.length > 0 ? forwarded : ['.'];
		case 'format':
			return [...prettierBaseArgs(cwd, false), ...(forwarded.length > 0 ? forwarded : ['.'])];
		case 'format:check':
			return [...prettierBaseArgs(cwd, true), ...(forwarded.length > 0 ? forwarded : ['.'])];
		case 'lint:markdown': {
			const hasTarget = forwarded.some((arg) => !arg.startsWith('-'));
			const args = ['--config', path.join(PACKAGE_ROOT, 'markdownlint-cli2.jsonc'), ...forwarded];
			if (!hasTarget) {
				args.push('**/*.md');
			}
			return args;
		}
		default:
			throw new Error(`Unsupported command "${command}".`);
	}
}

function main(argv) {
	let parsed;
	try {
		parsed = parseArgv(argv);
	} catch (error) {
		console.error(error instanceof Error ? error.message : String(error));
		return 2;
	}

	const { command, forwarded, values } = parsed;
	const cwd = values.cwd ? path.resolve(values.cwd) : process.cwd();

	if (values.version && command === undefined) {
		console.log(PACKAGE_JSON.version);
		return 0;
	}
	if (values.help && command === undefined) {
		printGeneralHelp();
		return 0;
	}
	if (command === undefined) {
		console.error('Missing command. Run textmode-lint --help for usage.');
		return 2;
	}
	if (values.help) {
		printCommandHelp(command);
		return 0;
	}

	if (command === 'check') {
		for (const step of ['format:check', 'lint', 'lint:markdown']) {
			console.log(`\n[textmode-lint] ${step}`);
			const status = runEngine(engineFor(step), commandArgs(step, [], cwd), { cwd });
			if (status !== 0) {
				return status;
			}
		}
		return 0;
	}

	return runEngine(engineFor(command), commandArgs(command, forwarded, cwd), { cwd });
}

process.exitCode = main(process.argv.slice(2));
