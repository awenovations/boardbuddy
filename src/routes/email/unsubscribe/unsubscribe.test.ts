import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryMongo, type MemoryMongo } from '$lib/server/lifecycle/memory-mongo';
import { signUnsub } from '$lib/server/lifecycle/unsubscribe';

const state = vi.hoisted(() => ({ db: null as MemoryMongo | null }));

vi.mock('$lib/db/mongo', () => ({
	default: Promise.resolve({
		db: () => state.db
	})
}));

process.env.NODE_ENV = 'test';
process.env.LIFECYCLE_UNSUB_SECRET = 'test-secret-please-123';

describe('unsubscribe page', () => {
	let db: MemoryMongo;

	beforeEach(() => {
		db = createMemoryMongo();
		state.db = db;
	});

	it('GET does not change the suppression list', async () => {
		const { load } = await import('./+page.server');
		const token = signUnsub('ada@example.com');
		const url = new URL('https://boardbuddy.cloud/email/unsubscribe');
		url.searchParams.set('token', token);
		const data = await load({ url } as Parameters<typeof load>[0]);
		expect(data).toEqual({ valid: true, masked: 'a***@example.com' });
		expect(await db.collection('email_suppressions').countDocuments({})).toBe(0);
	});

	it('accepts the RFC 8058 one-click POST and a bad token returns 400', async () => {
		const { actions } = await import('./+page.server');
		const token = signUnsub('ada@example.com');
		const url = new URL('https://boardbuddy.cloud/email/unsubscribe');
		url.searchParams.set('token', token);
		const request = new Request(url, {
			method: 'POST',
			headers: { 'content-type': 'application/x-www-form-urlencoded' },
			body: 'List-Unsubscribe=One-Click'
		});

		const result = await actions.default({ url, request } as Parameters<typeof actions.default>[0]);
		expect(result).toEqual({ done: true });
		const row = await db.collection('email_suppressions').findOne({ _id: 'ada@example.com' });
		expect(row).toMatchObject({ scope: 'lifecycle', reason: 'unsubscribed', source: 'link' });

		const createdAt = row?.createdAt;
		await actions.default({ url, request } as Parameters<typeof actions.default>[0]);
		const again = await db.collection('email_suppressions').findOne({ _id: 'ada@example.com' });
		expect(again?.createdAt).toBe(createdAt);
		expect(await db.collection('email_suppressions').countDocuments({})).toBe(1);

		const badUrl = new URL('https://boardbuddy.cloud/email/unsubscribe?token=nope');
		const bad = await actions.default({
			url: badUrl,
			request
		} as Parameters<typeof actions.default>[0]);
		expect(bad).toMatchObject({ status: 400 });
	});
});
