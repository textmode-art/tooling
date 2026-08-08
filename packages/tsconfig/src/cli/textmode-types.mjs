#!/usr/bin/env node

import fs from 'node:fs';
import process from 'node:process';
import { parseArgs } from 'node:util';

import {
	ProjectError,
	buildDeclarations,
	checkProject,
	describeProject,
	resolveProject,
	verifyDeclarations,
} from '../internal/project.mjs';

const PACKAGE_JSON = JSON.parse(fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
const COMMANDS = new Set(['check', 'build', 'verify', 'show-config']);

function printHelp() {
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
	console.log('  --version         Show version');
}

function parseCli(argv) {
	const parsed = parseArgs({
		args: argv,
		allowPositionals: true,
		strict: true,
		options: {
			cwd: { type: 'string' },
			project: { type: 'string' },
			help: { type: 'boolean', short: 'h' },
			version: { type: 'boolean' },
		},
	});
	if (parsed.values.version) return { action: 'version' };
	if (parsed.values.help && parsed.positionals.length === 0) return { action: 'help' };
	if (parsed.positionals.length !== 1 || !COMMANDS.has(parsed.positionals[0])) {
		throw new ProjectError('Expected one command: check, build, verify, or show-config.');
	}
	if (parsed.values.help) return { action: 'help' };
	return { action: 'run', command: parsed.positionals[0], values: parsed.values };
}

function run(argv) {
	let cli;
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
