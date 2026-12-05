#!/usr/bin/env node

import fs from 'node:fs';
import process from 'node:process';
import { parseArgs } from 'node:util';

import { checkProject, describeProject } from '../internal/check-project.js';
import { buildDeclarations, verifyDeclarations } from '../internal/declarations.js';
import { ProjectError, resolveProject } from '../internal/project.js';

const PACKAGE_JSON = JSON.parse(fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as {
	version: string;
};
const COMMANDS = new Set(['check', 'build', 'verify', 'show-config'] as const);
type Command = 'check' | 'build' | 'verify' | 'show-config';

type ParsedCli =
	| { action: 'help' }
	| { action: 'version' }
	| {
			action: 'run';
			command: Command;
			values: { cwd?: string; project?: string; help?: boolean; version?: boolean };
	  };

function printHelp(): void {
	console.log(`@textmode/tsconfig ${PACKAGE_JSON.version}`);
	console.log('');
	console.log('Usage: textmode-types <command> [options]');
	console.log('');
	console.log('Commands:');
	console.log('  check          Type-check the authored project and reject unclaimed TypeScript files');
	console.log('  build          Emit production declarations to dist/types');
	console.log('  verify         Resolve every package export from an isolated declaration consumer');
	console.log('  show-config    Print the resolved authoring and declaration programs');
	console.log('');
	console.log('Options:');
	console.log('  --cwd <dir>       Project root containing package.json');
	console.log('  --project <file>  TypeScript config relative to the project root');
	console.log('  --help, -h        Show help');
	console.log('  --version, -v     Show version');
}

function parseCli(argv: string[]): ParsedCli {
	const parsed = parseArgs({
		args: argv,
		allowPositionals: true,
		strict: true,
		options: {
			cwd: { type: 'string' },
			project: { type: 'string' },
			help: { type: 'boolean', short: 'h' },
			version: { type: 'boolean', short: 'v' },
		},
	});
	if (parsed.values.version) return { action: 'version' };
	if (parsed.values.help && parsed.positionals.length === 0) return { action: 'help' };
	const command = parsed.positionals[0] as Command | undefined;
	if (parsed.positionals.length !== 1 || !command || !COMMANDS.has(command)) {
		throw new ProjectError('Expected one command: check, build, verify, or show-config.');
	}
	if (parsed.values.help) return { action: 'help' };
	return { action: 'run', command, values: parsed.values };
}

function run(argv: string[]): void {
	let cli: ParsedCli;
	try {
		cli = parseCli(argv);
	} catch (error) {
		console.error(error instanceof Error ? error.message : String(error));
		process.exitCode = 2;
		return;
	}
	if (cli.action === 'help') {
		printHelp();
		return;
	}
	if (cli.action === 'version') {
		console.log(PACKAGE_JSON.version);
		return;
	}
	try {
		const project = resolveProject({ cwd: cli.values.cwd, project: cli.values.project });
		let ok = true;
		switch (cli.command) {
			case 'check':
				ok = checkProject(project);
				break;
			case 'build':
				ok = buildDeclarations(project);
				break;
			case 'verify':
				ok = verifyDeclarations(project);
				break;
			case 'show-config':
				console.log(JSON.stringify(describeProject(project), null, 2));
				break;
		}
		if (!ok) process.exitCode = 1;
	} catch (error) {
		console.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
		process.exitCode = error instanceof ProjectError ? 2 : 1;
	}
}

run(process.argv.slice(2));
