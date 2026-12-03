import { afterEach, describe, expect, it } from 'vitest';
import { maskEmail, signUnsub, verifyUnsub } from './unsubscribe';

const savedSecret = process.env.LIFECYCLE_UNSUB_SECRET;
const savedNode = process.env.NODE_ENV;
const savedDry = process.env.LIFECYCLE_DRY_RUN;

afterEach(() => {
	if (savedSecret === undefined) delete process.env.LIFECYCLE_UNSUB_SECRET;
	else process.env.LIFECYCLE_UNSUB_SECRET = savedSecret;
	if (savedNode === undefined) delete process.env.NODE_ENV;
	else process.env.NODE_ENV = savedNode;
	if (savedDry === undefined) delete process.env.LIFECYCLE_DRY_RUN;
	else process.env.LIFECYCLE_DRY_RUN = savedDry;
});

describe('unsubscribe tokens', () => {
	it('signs and verifies a normalized address', () => {
		process.env.NODE_ENV = 'test';
		process.env.LIFECYCLE_UNSUB_SECRET = 'test-secret-please-123';
		const token = signUnsub('  Ada@Example.com ');
		expect(verifyUnsub(token)).toEqual({ e: 'ada@example.com', s: 'lifecycle', v: 1 });
		expect(maskEmail('ada@example.com')).toBe('a***@example.com');
	});

	it('rejects tampering, truncation, an extra segment, and the wrong secret', () => {
		process.env.NODE_ENV = 'test';
		process.env.LIFECYCLE_UNSUB_SECRET = 'test-secret-please-123';
		const token = signUnsub('ada@example.com');
		const [payload, signature] = token.split('.');
		expect(verifyUnsub(null)).toBeNull();
		expect(verifyUnsub(payload)).toBeNull();
		expect(verifyUnsub(`${payload.slice(0, -2)}aa.${signature}`)).toBeNull();
		expect(verifyUnsub(`${payload}.${signature}x`)).toBeNull();
		expect(verifyUnsub(`${payload}.${signature}.extra`)).toBeNull();

		process.env.LIFECYCLE_UNSUB_SECRET = 'different-secret-4567';
		expect(verifyUnsub(token)).toBeNull();
	});
});
