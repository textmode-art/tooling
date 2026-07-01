#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const packageDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const policyPath = path.join(packageDir, 'policy.json');

function readJson(filePath) {
	return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function getPackageVersion(packageJson, section, dependencyName) {
	return packageJson[section]?.[dependencyName];
}

function collectIssues(packageJson, policy) {
	const issues = [];
	const dependencySections = ['dependencies', 'devDependencies', 'optionalDependencies'];

	for (const [dependencyName, expectedRange] of Object.entries(policy.dependencies ?? {})) {
		const actual = dependencySections
			.map((section) => [section, getPackageVersion(packageJson, section, dependencyName)])
			.find(([, version]) => version !== undefined);

		if (!actual) {
			continue;
		}

		const [section, version] = actual;
		if (version !== expectedRange) {
			issues.push(`${section}.${dependencyName} must be ${expectedRange}, found ${version}.`);
		}
	}

	for (const [dependencyName, expectedRange] of Object.entries(policy.peerDependencies ?? {})) {
		const version = getPackageVersion(packageJson, 'peerDependencies', dependencyName);
		if (version !== undefined && version !== expectedRange) {
			issues.push(`peerDependencies.${dependencyName} must be ${expectedRange}, found ${version}.`);
		}
	}

	return issues;
}

const packageJsonPath = path.resolve(process.cwd(), 'package.json');
const packageJson = readJson(packageJsonPath);
const policy = readJson(policyPath);
const issues = collectIssues(packageJson, policy);

if (issues.length === 0) {
	console.log('Dependency policy check passed.');
} else {
	console.error('Dependency policy check failed:');
	for (const issue of issues) {
		console.error(`- ${issue}`);
	}
	process.exitCode = 1;
}
