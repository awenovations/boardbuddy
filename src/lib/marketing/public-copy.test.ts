import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const roots = ['src', 'README.md'];

const forbidden = [
	'[VERIFY]',
	'Board Buddy',
	'cancel anytime',
	'enterprise-grade',
	'helps teams',
	'assign team members',
	'analytics and reporting',
	'SOC 2',
	'ISO 27001',
	'encrypted at rest',
	'99.9%',
	'zero-knowledge',
	'bank-level'
];

const walk = (path: string): string[] => {
	const info = statSync(path);
	if (info.isFile()) return [path];

	return readdirSync(path).flatMap((entry) => {
		if (entry === 'node_modules' || entry === '.svelte-kit') return [];
		return walk(join(path, entry));
	});
};

describe('public copy', () => {
	it('does not ship unverified or unsupported claims', () => {
		const files = roots.flatMap((root) => walk(root));
		const hits: string[] = [];

		for (const file of files) {
			if (!/\.(svelte|ts|js|md|html)$/.test(file) || file.endsWith('.test.ts')) continue;
			const text = readFileSync(file, 'utf8').toLowerCase();
			for (const phrase of forbidden) {
				if (text.includes(phrase.toLowerCase())) hits.push(`${file}: ${phrase}`);
			}
		}

		expect(hits).toEqual([]);
	});
});
