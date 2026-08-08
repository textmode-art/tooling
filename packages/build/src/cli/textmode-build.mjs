#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { runEngine } from '../internal/engines.mjs';

const PACKAGE_JSON = JSON.parse(fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));

const COMMANDS = new Set(['build', 'dev', 'preview', 'test', 'test:watch']);

function printGeneralHelp() {
	console.log(`@textmode/build ${PACKAGE_JSON.version}`);
	console.log('');
	console.log('Usage: textmode-build <command> [options]');
	console.log('');
	console.log('Commands:');
	console.log('  build [args...]           Build the library with Vite');
	console.log('  dev [args...]             Run the Vite dev server');
	console.log('  preview [args...]         Preview the production build with Vite');
	console.log('  test [args...]            Run tests with Vitest (single run)');
	console.log('  test:watch [args...]      Run tests with Vitest in watch mode');
	console.log('');
	console.log('Common options:');
	console.log('  --cwd <directory>         Directory to run the engine in');
	console.log('  --help, -h                Show help');
	console.log('  --version, -v             Show version');
	console.log('');
	console.log('Every argument after the command is forwarded to the underlying engine.');
}

function printCommandHelp(command) {
	const usage = {
		build: 'textmode-build build [args...]',
		dev: 'textmode-build dev [args...]',
		preview: 'textmode-build preview [args...]',
		test: 'textmode-build test [args...]',
		'test:watch': 'textmode-build test:watch [args...]',
	};
	console.log(`Usage: ${usage[command]}`);
}

function parseArgv(argv) {
	const values = { cwd: undefined, help: false, version: false };
	const rest = [];
	let commandSeen = false;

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
		if (!commandSeen) {
			if (arg === '--help' || arg === '-h') {
				values.help = true;
				continue;
			}
			if (arg === '--version' || arg === '-v') {
				values.version = true;
				continue;
			}
			if (!arg.startsWith('-')) {
				commandSeen = true;
			}
		}
		rest.push(arg);
	}

	const [command, ...forwarded] = rest;
	if (command !== undefined && !COMMANDS.has(command)) {
		throw new Error(`Unknown command "${command}".`);
	}

	return { command, forwarded, values };
}

function engineAndArgs(command, forwarded) {
	switch (command) {
		case 'build':
			return { engine: 'vite', args: ['build', ...forwarded] };
		case 'dev':
			return { engine: 'vite', args: forwarded };
		case 'preview':
			return { engine: 'vite', args: ['preview', ...forwarded] };
		case 'test':
			return { engine: 'vitest', args: ['run', ...forwarded] };
		case 'test:watch':
			return { engine: 'vitest', args: forwarded };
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
		console.error('Missing command. Run textmode-build --help for usage.');
		return 2;
	}
	if (values.help) {
		printCommandHelp(command);
		return 0;
	}

	const { engine, args } = engineAndArgs(command, forwarded);
	return runEngine(engine, args, { cwd });
}

process.exitCode = main(process.argv.slice(2));
