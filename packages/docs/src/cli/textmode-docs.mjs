#!/usr/bin/env node

import fs from 'node:fs';
import process from 'node:process';
import { parseArgs } from 'node:util';

import { reconcileDates } from '../internal/reconcile-dates.js';
import { formatResolvedConfig, resolveDocsConfig } from '../internal/config.js';
import {
	addApiLinks,
	checkApiDocumentation,
	checkDocumentation,
	generateDocumentation,
	watchDocumentation,
} from '../internal/operations.js';

const PACKAGE_JSON = JSON.parse(fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
const COMMANDS = new Set(['check', 'build', 'watch', 'api-check']);

function printGeneralHelp() {
	console.log(`@textmode/docs ${PACKAGE_JSON.version}`);
	console.log('');
	console.log('Usage: textmode-docs <command> [options]');
	console.log('');
	console.log('Commands:');
	console.log('  check                         Validate generated docs, public API docs, and examples');
	console.log('  build [--out <directory>]     Generate documentation');
	console.log('  watch [--out <directory>]     Generate documentation and watch for changes');
	console.log('  dates reconcile --baseline <directory> --target <directory> [--date YYYY-MM-DD]');
	console.log('  links add                     Insert or update public API links in source JSDoc');
	console.log('  api-check [--include-accessors]');
	console.log('                                Run the focused public API documentation check');
	console.log('');
	console.log('Common options:');
	console.log('  --cwd <directory>             Project root containing package.json');
	console.log('  --config <file>               Config path relative to the project root');
	console.log('  --show-config                 Print resolved configuration and exit');
	console.log('  --help, -h                    Show help');
	console.log('  --version                     Show version');
}

function printCommandHelp(command) {
	const usage = {
		check: 'textmode-docs check [--cwd <directory>] [--config <file>] [--show-config]',
		build: 'textmode-docs build [--out <directory>] [--cwd <directory>] [--config <file>] [--show-config]',
		watch: 'textmode-docs watch [--out <directory>] [--cwd <directory>] [--config <file>] [--show-config]',
		'api-check':
			'textmode-docs api-check [--include-accessors] [--cwd <directory>] [--config <file>] [--show-config]',
		'links add': 'textmode-docs links add [--cwd <directory>] [--config <file>] [--show-config]',
	};
	console.log(`Usage: ${usage[command]}`);
}

function parseCli(argv) {
	const parsed = parseArgs({
		args: argv,
		allowPositionals: true,
		strict: true,
		options: {
			cwd: { type: 'string' },
			config: { type: 'string' },
			out: { type: 'string' },
			'show-config': { type: 'boolean' },
			'include-accessors': { type: 'boolean' },
			help: { type: 'boolean', short: 'h' },
			version: { type: 'boolean' },
		},
	});

	if (parsed.values.version) {
		if (parsed.positionals.length > 0) {
			throw new Error('--version does not accept a command.');
		}
		return { action: 'version' };
	}

	if (parsed.positionals.length === 0) {
		if (parsed.values.help) {
			return { action: 'help' };
		}
		throw new Error('Missing command. Run textmode-docs --help for usage.');
	}

	let command = parsed.positionals[0];
	let expectedPositionals = 1;
	if (command === 'links') {
		if (parsed.positionals[1] !== 'add') {
			throw new Error('The links command requires the "add" subcommand.');
		}
		command = 'links add';
		expectedPositionals = 2;
	} else if (!COMMANDS.has(command)) {
		throw new Error(`Unknown command "${command}".`);
	}
	if (parsed.positionals.length !== expectedPositionals) {
		throw new Error(`Unexpected positional argument "${parsed.positionals[expectedPositionals]}".`);
	}

	if (parsed.values.out !== undefined && command !== 'build' && command !== 'watch') {
		throw new Error('--out is supported only by build and watch.');
	}
	if (parsed.values['include-accessors'] && command !== 'api-check') {
		throw new Error('--include-accessors is supported only by api-check.');
	}

	return {
		action: parsed.values.help ? 'command-help' : 'run',
		command,
		values: parsed.values,
	};
}

function commandDetails(command) {
	return {
		name: command,
		emit: command === 'api-check' || command === 'links add' || command === 'check' ? 'temporary' : 'docs',
		strict: command === 'check',
		watch: command === 'watch',
		origins: {
			emit: `command:${command}`,
			strict: `command:${command}`,
			watch: `command:${command}`,
		},
	};
}

async function run(argv) {
	if (argv[0] === 'dates' && argv[1] === 'reconcile') {
		try {
			const { values, positionals } = parseArgs({
				args: argv.slice(2),
				strict: true,
				options: { baseline: { type: 'string' }, target: { type: 'string' }, date: { type: 'string' } },
			});
			if (positionals.length || !values.baseline || !values.target)
				throw new Error(
					'Usage: textmode-docs dates reconcile --baseline <directory> --target <directory> [--date YYYY-MM-DD]'
				);
			const count = await reconcileDates(values);
			console.log(`Reconciled dates for ${count} pages.`);
		} catch (error) {
			console.error(error instanceof Error ? error.message : String(error));
			process.exitCode = 1;
		}
		return;
	}
	let cli;
	try {
		cli = parseCli(argv);
	} catch (error) {
		console.error(error instanceof Error ? error.message : String(error));
		process.exitCode = 2;
		return;
	}

	if (cli.action === 'help') {
		printGeneralHelp();
		return;
	}
	if (cli.action === 'version') {
		console.log(PACKAGE_JSON.version);
		return;
	}
	if (cli.action === 'command-help') {
		printCommandHelp(cli.command);
		return;
	}

	try {
		const config = await resolveDocsConfig({
			cwd: cli.values.cwd,
			configPath: cli.values.config,
			out: cli.values.out,
		});
		if (cli.values['show-config']) {
			console.log(
				JSON.stringify(
					{
						...formatResolvedConfig(config),
						command: commandDetails(cli.command),
					},
					null,
					2
				)
			);
			return;
		}

		let result;
		switch (cli.command) {
			case 'check':
				result = await checkDocumentation(config);
				break;
			case 'build':
				result = await generateDocumentation(config);
				break;
			case 'watch':
				result = await watchDocumentation(config);
				break;
			case 'api-check':
				result = await checkApiDocumentation(config, {
					includeAccessors: cli.values['include-accessors'],
				});
				break;
			case 'links add':
				result = await addApiLinks(config);
				break;
		}

		if (!result?.ok) {
			process.exitCode = 1;
		}
	} catch (error) {
		console.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
		process.exitCode = 2;
	}
}

await run(process.argv.slice(2));
