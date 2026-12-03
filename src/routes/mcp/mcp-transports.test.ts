import { beforeEach, describe, expect, it, vi } from 'vitest';
import { hashApiKey, type ApiKeyDoc } from '$lib/server/api-keys';
import { EMAIL_UNVERIFIED_MESSAGE, TRIAL_ENDED_MESSAGE, TRIAL_MS } from '$lib/server/entitlements';

const SECRET = 'good-key';
const KEY_ID = 'key-doc-1';

const { db } = vi.hoisted(() => ({
	db: { keys: [] as ApiKeyDoc[], users: [] as Record<string, unknown>[] }
}));

vi.mock('$lib/db/mongo', () => {
	const match = (doc: object, filter: Record<string, unknown>) =>
		Object.entries(filter).every(([key, value]) => (doc as Record<string, unknown>)[key] === value);

	const collection = (rows: object[]) => ({
		async findOne(filter: Record<string, unknown>) {
			return rows.find((doc) => match(doc, filter)) ?? null;
		},
		async insertOne(doc: object) {
			rows.push({ ...doc });
		},
		async deleteOne(filter: Record<string, unknown>) {
			const index = rows.findIndex((doc) => match(doc, filter));
			if (index >= 0) rows.splice(index, 1);
		},
		async updateOne(filter: Record<string, unknown>, update: { $set: object }) {
			const doc = rows.find((row) => match(row, filter));
			if (doc) Object.assign(doc, update.$set);
		}
	});

	return {
		default: Promise.resolve({
			db: () => ({
				collection: (name: string) => collection(name === 'users' ? db.users : db.keys)
			})
		})
	};
});

import { DELETE, GET, POST } from './+server';

const HEADERS = {
	Accept: 'application/json, text/event-stream',
	'Content-Type': 'application/json'
};

const INIT = JSON.stringify({
	jsonrpc: '2.0',
	id: 1,
	method: 'initialize',
	params: {
		protocolVersion: '2025-06-18',
		capabilities: {},
		clientInfo: { name: 'vitest', version: '0' }
	}
});

function post(body: string, authorization?: string) {
	const headers: Record<string, string> = { ...HEADERS };
	if (authorization !== undefined) headers.Authorization = authorization;
	return POST({
		request: new Request('http://localhost/mcp', { method: 'POST', headers, body })
	} as Parameters<typeof POST>[0]);
}

beforeEach(() => {
	db.keys = [
		{
			_id: KEY_ID,
			user_id: 'user-1',
			name: 'primary',
			prefix: SECRET.slice(0, 8),
			key_hash: hashApiKey(SECRET),
			created_at: 1,
			last_used: null
		}
	];
	db.users = [{ _id: 'user-1', createdDate: Date.now(), role: 'lifetime', emailVerified: true }];
});

describe('POST /mcp', () => {
	it('rejects a missing or unknown key', async () => {
		const missing = await post(INIT);
		expect(missing.status).toBe(401);
		expect(await missing.json()).toEqual({ error: 'Missing API key' });

		const unknown = await post(INIT, 'Bearer nope');
		expect(unknown.status).toBe(401);
		expect(await unknown.json()).toEqual({ error: 'Invalid API key' });
		expect(db.keys[0].last_used).toBeNull();
	});

	it('accepts a hashed key, including a bare secret, and rejects the document id', async () => {
		const response = await post(INIT, `Bearer ${SECRET}`);
		const body = await response.json();
		expect(response.status).toBe(200);
		expect(response.headers.get('mcp-session-id')).toBeNull();
		expect(body.result.serverInfo.name).toBe('boardbuddy');
		expect(db.keys[0].last_used).not.toBeNull();

		expect((await post(INIT, SECRET)).status).toBe(200);

		db.keys[0].last_used = null;
		expect((await post(INIT, `Bearer ${KEY_ID}`)).status).toBe(401);
		expect(db.keys).toHaveLength(1);
		expect(db.keys[0].last_used).toBeNull();
	});

	it('migrates a legacy plaintext key and keeps that secret working', async () => {
		const raw = '6f1b9c3e-1a2b-4c5d-9e8f-001122334455';
		db.keys = [{ _id: raw, user_id: 'user-1', name: 'legacy', created_at: 5, last_used: null }];

		expect((await post(INIT, `Bearer ${raw}`)).status).toBe(200);
		expect(db.keys).toHaveLength(1);
		expect(db.keys[0]._id).not.toBe(raw);
		expect(db.keys[0].key_hash).toBe(hashApiKey(raw));

		expect((await post(INIT, `Bearer ${raw}`)).status).toBe(200);
		expect(db.keys).toHaveLength(1);
	});

	it('enforces the trial paywall and unverified-email gate', async () => {
		db.users[0] = {
			_id: 'user-1',
			createdDate: Date.now() - TRIAL_MS - 1,
			role: 'trial',
			emailVerified: true
		};
		const trial = await post('{not json', `Bearer ${SECRET}`);
		expect(trial.status).toBe(402);
		expect(await trial.json()).toEqual({ error: TRIAL_ENDED_MESSAGE });
		expect(db.keys[0].last_used).toBeNull();

		db.users[0] = { _id: 'user-1', createdDate: Date.now(), role: 'trial', emailVerified: false };
		const unverified = await post(INIT, `Bearer ${SECRET}`);
		expect(unverified.status).toBe(403);
		expect(await unverified.json()).toEqual({ message: EMAIL_UNVERIFIED_MESSAGE });
		expect(db.keys[0].last_used).toBeNull();
	});

	it('returns 405 for GET and DELETE', async () => {
		for (const [method, handler] of [
			['GET', GET],
			['DELETE', DELETE]
		] as const) {
			const response = await handler({
				request: new Request('http://localhost/mcp', { method })
			} as Parameters<typeof GET>[0]);
			expect(response.status).toBe(405);
			expect(response.headers.get('allow')).toBe('POST, OPTIONS');
		}
	});
});
