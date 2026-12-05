#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { runEngine } from '../internal/engines.js';
import { installGitHooks } from '../internal/hooks.js';

const PACKAGE_JSON = JSON.parse(fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as {
	version: string;
};
const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

type Command = 'release' | 'hooks' | 'format-staged' | 'hook';

const COMMANDS = new Set<Command>(['release', 'hooks', 'format-staged', 'hook']);

function printGeneralHelp(): void {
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

function printCommandHelp(command: Command): void {
	const usage: Record<Command, string> = {
		release: 'textmode-release release [args...]',
		hooks: 'textmode-release hooks',
		'format-staged': 'textmode-release format-staged [files...]',
		hook: 'textmode-release hook <commit-msg|pre-commit> [args...]',
	};
	console.log(`Usage: ${usage[command]}`);
}

function parseArgv(argv: string[]): {
	command: Command | undefined;
	forwarded: string[];
	values: { cwd: string | undefined; help: boolean; version: boolean };
} {
	const values: { cwd: string | undefined; help: boolean; version: boolean } = {
		cwd: undefined,
		help: false,
		version: false,
	};
	const rest: string[] = [];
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

	const [rawCommand, ...forwarded] = rest;
	if (rawCommand !== undefined && !COMMANDS.has(rawCommand as Command)) {
		throw new Error(`Unknown command "${rawCommand}".`);
	}
	const command = rawCommand as Command | undefined;
	if (command === 'hooks' && forwarded.length > 0) {
		throw new Error(`The ${command} command does not accept arguments.`);
	}

	return { command, forwarded, values };
}

function runRelease(forwarded: string[], cwd: string): number {
	const releaseConfig = path.join(PACKAGE_ROOT, 'dist', 'lib', 'release-config-cli.js');
	return runEngine('semantic-release', 'semantic-release', ['--extends', releaseConfig, ...forwarded], { cwd });
}

function runFormatStaged(files: string[], cwd: string): number {
	if (files.length === 0) {
		console.error('format-staged requires at least one staged file.');
		return 2;
	}
	return runEngine('@textmode/lint', 'textmode-lint', ['format', ...files], { cwd });
}

function runManagedHook(args: string[], cwd: string): number {
	const [hookName, ...hookArgs] = args;
	if (hookName === 'commit-msg') {
		const commitlintConfig = path.join(PACKAGE_ROOT, 'commitlint.config.cjs');
		const messageFile = hookArgs[0];
		if (!messageFile) {
			console.error('commit-msg hook requires a commit message file path.');
			return 2;
		}
		return runEngine('@commitlint/cli', 'commitlint', ['--config', commitlintConfig, '--edit', messageFile], {
			cwd,
		});
	}
	if (hookName === 'pre-commit') {
		const lintStagedConfig = path.join(PACKAGE_ROOT, 'lint-staged.config.cjs');
		return runEngine('lint-staged', 'lint-staged', ['--config', lintStagedConfig, ...hookArgs], { cwd });
	}
	console.error(`Unknown hook "${hookName ?? ''}". Expected "commit-msg" or "pre-commit".`);
	return 2;
}

function main(argv: string[]): number {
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
			return installGitHooks({ cwd }) ? 0 : 1;
		case 'format-staged':
			return runFormatStaged(forwarded, cwd);
		case 'hook':
			return runManagedHook(forwarded, cwd);
	}
}

process.exitCode = main(process.argv.slice(2));
