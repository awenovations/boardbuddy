import { ObjectId } from 'mongodb';
import { describe, expect, it } from 'vitest';
import { idVariants } from './ids';

describe('idVariants', () => {
	it('keeps a string user id as a string', () => {
		expect(idVariants('user-1')).toEqual(['user-1']);
	});

	it('also matches a 24-hex id stored as an ObjectId', () => {
		const hex = '64b7f3c2a1d4e5f60718293a';
		const values = idVariants(hex);
		expect(values[0]).toBe(hex);
		expect(values[1]).toBeInstanceOf(ObjectId);
		expect(String(values[1])).toBe(hex);
	});
});
