#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { runEngine } from '../internal/engines.mjs';
import { installGitHooks } from '../internal/hooks.mjs';

const PACKAGE_JSON = JSON.parse(fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const COMMANDS = new Set(['release', 'hooks', 'format-staged']);

function printGeneralHelp() {
	console.log(`@textmode/release ${PACKAGE_JSON.version}`);
	console.log('');
	console.log('Usage: textmode-release <command> [options]');
	console.log('');
	console.log('Commands:');
	console.log('  release [args...]          Run semantic-release with the shared config');
	console.log('  hooks                      Install managed Git hooks (commitlint, lint-staged, push guard)');
	console.log('  format-staged [files...]   Format staged files with the shared Prettier config (internal)');
	console.log('');
	console.log('Common options:');
	console.log('  --cwd <directory>         Directory to run in');
	console.log('  --help, -h                Show help');
	console.log('  --version, -v             Show version');
	console.log('');
	console.log('Every argument after the release command is forwarded to semantic-release.');
}

function printCommandHelp(command) {
	const usage = {
		release: 'textmode-release release [args...]',
		hooks: 'textmode-release hooks',
		'format-staged': 'textmode-release format-staged [files...]',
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
	if (command !== 'release' && command !== 'format-staged' && forwarded.length > 0) {
		throw new Error(`The ${command} command does not accept arguments.`);
	}

	return { command, forwarded, values };
}

function runRelease(forwarded, cwd) {
	const releaseConfig = path.join(PACKAGE_ROOT, 'src', 'lib', 'release-config.js');
	return runEngine('semantic-release', 'semantic-release', ['--extends', releaseConfig, ...forwarded], { cwd });
}

function runFormatStaged(files, cwd) {
	if (files.length === 0) {
		console.error('format-staged requires at least one staged file.');
		return 2;
	}
	return runEngine('@textmode/lint', 'textmode-lint', ['format', ...files], { cwd });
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
		console.error('Missing command. Run textmode-release --help for usage.');
		return 2;
	}
	if (values.help) {
		printCommandHelp(command);
		return 0;
	}

	switch (command) {
		case 'release':
			return runRelease(forwarded, cwd);
		case 'hooks':
			return installGitHooks({ cwd }) === false ? 1 : 0;
		case 'format-staged':
			return runFormatStaged(forwarded, cwd);
		default:
			return 2;
	}
}

process.exitCode = main(process.argv.slice(2));
