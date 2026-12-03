import { readFileSync } from 'node:fs';
import type { Handle } from '@sveltejs/kit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { csrf } from '../../hooks/csrf';
import { hashApiKey, type ApiKeyDoc } from '$lib/server/api-keys';
import { EMAIL_UNVERIFIED_MESSAGE, TRIAL_ENDED_MESSAGE, TRIAL_MS } from '$lib/server/entitlements';
import { subscribeToTaskChanges } from '$lib/server/task-events';
import { mcpSessions } from '$lib/mcp-sessions.js';

const PRIMARY_ID = 'key-doc-1';
const PRIMARY_SECRET = 'good-key';

interface TaskDoc {
	_id: string;
	user_id: string;
	column?: string;
	project_id?: string;
	cardType?: string;
	[key: string]: unknown;
}

interface UserDoc {
	_id: string;
	createdDate?: number | null;
	role?: string | null;
	emailVerified?: boolean;
}

const { dbState } = vi.hoisted(() => {
	const dbState = {
		connectError: null as Error | null,
		keys: [] as ApiKeyDoc[],
		users: [] as UserDoc[],
		tasks: [] as TaskDoc[]
	};
	return { dbState };
});

vi.mock('$lib/db/mongo', () => {
	const matches = (doc: object, filter: Record<string, unknown>): boolean => {
		if (filter.$or && Array.isArray(filter.$or)) {
			const { $or, ...rest } = filter;
			if (!matches(doc, rest)) return false;
			return $or.some((branch) => matches(doc, branch as Record<string, unknown>));
		}
		return Object.entries(filter).every(([key, value]) => {
			const current = (doc as Record<string, unknown>)[key];
			if (value && typeof value === 'object' && '$in' in (value as object)) {
				return (value as { $in: unknown[] }).$in.map(String).includes(String(current));
			}
			return current === value;
		});
	};

	const client = {
		db() {
			return {
				collection(name: string) {
					if (name === 'api_keys') {
						return {
							async findOne(filter: Record<string, unknown>) {
								return dbState.keys.find((doc) => matches(doc, filter)) ?? null;
							},
							async insertOne(doc: ApiKeyDoc) {
								dbState.keys.push({ ...doc });
							},
							async deleteOne(filter: Record<string, unknown>) {
								const index = dbState.keys.findIndex((doc) => matches(doc, filter));
								if (index >= 0) dbState.keys.splice(index, 1);
							},
							async updateOne(
								filter: Record<string, unknown>,
								update: { $set: Partial<ApiKeyDoc> }
							) {
								const doc = dbState.keys.find((candidate) => matches(candidate, filter));
								if (doc) Object.assign(doc, update.$set);
							},
							find(filter: Record<string, unknown>) {
								return {
									async toArray() {
										return dbState.keys.filter((doc) => matches(doc, filter));
									}
								};
							}
						};
					}

					if (name === 'users') {
						return {
							async findOne(filter: Record<string, unknown>) {
								return dbState.users.find((doc) => matches(doc, filter)) ?? null;
							}
						};
					}

					if (name === 'tasks') {
						return {
							async insertOne(doc: TaskDoc) {
								dbState.tasks.push(doc);
								return { acknowledged: true, insertedId: doc._id };
							},
							async findOne(filter: Record<string, unknown>) {
								return dbState.tasks.find((task) => matches(task, filter)) ?? null;
							},
							find(filter: Record<string, unknown>) {
								const chain = {
									sort() {
										return chain;
									},
									limit() {
										return chain;
									},
									async toArray() {
										return dbState.tasks.filter((task) => matches(task, filter));
									}
								};
								return chain;
							},
							async countDocuments(filter: Record<string, unknown>) {
								return dbState.tasks.filter((task) => matches(task, filter)).length;
							},
							async deleteOne(filter: { _id: string }) {
								const index = dbState.tasks.findIndex((task) => task._id === filter._id);
								if (index >= 0) dbState.tasks.splice(index, 1);
								return { deletedCount: index >= 0 ? 1 : 0 };
							}
						};
					}

					throw new Error(`unexpected collection ${name}`);
				}
			};
		}
	};

	const clientPromise = {
		then(
			onFulfilled: (value: typeof client) => unknown,
			onRejected?: (reason: unknown) => unknown
		) {
			const pending = dbState.connectError
				? Promise.reject(dbState.connectError)
				: Promise.resolve(client);
			return pending.then(onFulfilled, onRejected);
		}
	};

	return { default: clientPromise };
});

import { DELETE, GET, OPTIONS, POST } from './+server';
import { GET as sseGET } from './sse/+server';
import { OPTIONS as messageOPTIONS, POST as messagePOST } from './message/+server';

const ACCEPT = 'application/json, text/event-stream';
const TOOL_NAMES = [
	'list_columns',
	'list_tasks',
	'create_task',
	'update_task',
	'delete_task',
	'move_tasks',
	'get_project',
	'get_user_profile'
];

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

function request(url: string, init: RequestInit = {}) {
	return new Request(url, init);
}

async function mcp(
	method: string,
	body?: string,
	headers: Record<string, string> = {},
	handler: typeof POST | typeof GET | typeof DELETE | typeof OPTIONS = POST
) {
	const init: RequestInit = { method, headers };
	if (body !== undefined) init.body = body;
	const response = await handler({
		request: request('http://localhost/mcp', init)
	} as Parameters<typeof POST>[0]);
	return response;
}

function authed(extra: Record<string, string> = {}, key = PRIMARY_SECRET) {
	return {
		Authorization: `Bearer ${key}`,
		Accept: ACCEPT,
		'Content-Type': 'application/json',
		...extra
	};
}

function primaryKey() {
	return dbState.keys.find((doc) => doc._id === PRIMARY_ID);
}

beforeEach(() => {
	dbState.connectError = null;
	dbState.keys.length = 0;
	dbState.users.length = 0;
	dbState.tasks.length = 0;
	dbState.keys.push({
		_id: PRIMARY_ID,
		user_id: 'user-1',
		name: 'primary',
		prefix: PRIMARY_SECRET.slice(0, 8),
		key_hash: hashApiKey(PRIMARY_SECRET),
		created_at: 1,
		last_used: null
	});
	dbState.users.push({
		_id: 'user-1',
		createdDate: Date.now(),
		role: 'lifetime',
		emailVerified: true
	});
	mcpSessions.clear();
});

describe('POST /mcp auth', () => {
	it('returns 401 before Accept or body checks when the key is missing', async () => {
		const response = await mcp('POST', '{not json', {
			Accept: 'application/xml',
			'Content-Type': 'application/xml'
		});

		expect(response.status).toBe(401);
		expect(response.headers.get('content-type')).toBe('application/json');
		expect(response.headers.get('www-authenticate')).toBe('Bearer realm="boardbuddy"');
		expect(await response.json()).toEqual({ error: 'Missing API key' });
	});

	it('returns 401 for an unknown key and does not touch last_used', async () => {
		const response = await mcp('POST', INIT, authed({}, 'nope'));

		expect(response.status).toBe(401);
		expect(response.headers.get('www-authenticate')).toBe('Bearer realm="boardbuddy"');
		expect(await response.json()).toEqual({ error: 'Invalid API key' });
		expect(primaryKey()?.last_used).toBeNull();
	});

	it('accepts a bare key without the Bearer prefix and stamps last_used', async () => {
		const before = Date.now();
		const response = await mcp('POST', INIT, {
			Authorization: 'good-key',
			Accept: ACCEPT,
			'Content-Type': 'application/json'
		});

		expect(response.status).toBe(200);
		const lastUsed = primaryKey()?.last_used ?? 0;
		expect(lastUsed).toBeGreaterThanOrEqual(before);
	});

	it('authenticates a hashed key and rejects the document id', async () => {
		const response = await mcp('POST', INIT, authed());
		expect(response.status).toBe(200);
		expect(primaryKey()?.last_used).not.toBeNull();

		primaryKey()!.last_used = null;
		const byId = await mcp('POST', INIT, authed({}, PRIMARY_ID));
		expect(byId.status).toBe(401);
		expect(await byId.json()).toEqual({ error: 'Invalid API key' });
		expect(primaryKey()?.last_used).toBeNull();
		expect(dbState.keys).toHaveLength(1);
	});

	it('migrates a legacy plaintext key and keeps the secret working', async () => {
		const raw = '6f1b9c3e-1a2b-4c5d-9e8f-001122334455';
		dbState.keys.length = 0;
		dbState.keys.push({
			_id: raw,
			user_id: 'user-1',
			name: 'legacy',
			created_at: 5,
			last_used: null
		});

		const first = await mcp('POST', INIT, authed({}, raw));
		expect(first.status).toBe(200);
		expect(dbState.keys).toHaveLength(1);
		expect(dbState.keys[0]._id).not.toBe(raw);
		expect(dbState.keys[0].key_hash).toBe(hashApiKey(raw));
		expect(dbState.keys[0].prefix).toBe(raw.slice(0, 8));
		expect(dbState.keys[0].last_used).not.toBeNull();
		expect(dbState.keys.some((doc) => doc._id === raw)).toBe(false);

		const second = await mcp('POST', INIT, authed({}, raw));
		expect(second.status).toBe(200);
		expect(dbState.keys).toHaveLength(1);
	});

	it('returns 402 for an expired trial and does not stamp last_used', async () => {
		dbState.users[0] = {
			_id: 'user-1',
			createdDate: Date.now() - TRIAL_MS - 1,
			role: 'trial',
			emailVerified: true
		};

		const response = await mcp('POST', '{not json', {
			Authorization: `Bearer ${PRIMARY_SECRET}`,
			Accept: 'application/json',
			'Content-Type': 'application/json'
		});

		expect(response.status).toBe(402);
		expect(response.headers.get('www-authenticate')).toBeNull();
		expect(await response.json()).toEqual({ error: TRIAL_ENDED_MESSAGE });
		expect(primaryKey()?.last_used).toBeNull();
	});

	it('returns 403 for an unverified owner', async () => {
		dbState.users[0].emailVerified = false;

		const response = await mcp('POST', INIT, authed());
		expect(response.status).toBe(403);
		expect(await response.json()).toEqual({ message: EMAIL_UNVERIFIED_MESSAGE });
		expect(primaryKey()?.last_used).toBeNull();
	});

	it('hides a deleted owner behind invalid API key', async () => {
		dbState.users.length = 0;

		const response = await mcp('POST', INIT, authed());
		expect(response.status).toBe(401);
		expect(response.headers.get('www-authenticate')).toBe('Bearer realm="boardbuddy"');
		expect(await response.json()).toEqual({ error: 'Invalid API key' });
		expect(primaryKey()?.last_used).toBeNull();
	});

	it('allows an active trial and an admin whose trial window has passed', async () => {
		dbState.users[0] = {
			_id: 'user-1',
			createdDate: Date.now(),
			role: 'trial',
			emailVerified: true
		};
		const trial = await mcp('POST', INIT, authed());
		expect(trial.status).toBe(200);

		dbState.users[0] = {
			_id: 'user-1',
			createdDate: 0,
			role: 'admin',
			emailVerified: true
		};
		const admin = await mcp('POST', INIT, authed());
		expect(admin.status).toBe(200);
	});
});

describe('POST /mcp streamable http', () => {
	it('initializes with a JSON body and no session id', async () => {
		const response = await mcp('POST', INIT, authed());
		const body = await response.json();

		expect(response.status).toBe(200);
		expect(response.headers.get('content-type')).toContain('application/json');
		expect(response.headers.get('mcp-session-id')).toBeNull();
		expect(body.result.serverInfo).toEqual({ name: 'boardbuddy', version: '1.0.0' });
		expect(body.result.capabilities.tools).toEqual({});
	});

	it('answers notifications/initialized with 202 and an empty body', async () => {
		const response = await mcp(
			'POST',
			JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }),
			authed()
		);

		expect(response.status).toBe(202);
		expect(await response.text()).toBe('');
	});

	it('lists the eight tools in registry order without a prior initialize', async () => {
		const response = await mcp(
			'POST',
			JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' }),
			authed({ 'Mcp-Protocol-Version': '2025-06-18' })
		);
		const body = await response.json();

		expect(response.status).toBe(200);
		expect(body.result.tools.map((tool: { name: string }) => tool.name)).toEqual(TOOL_NAMES);
	});

	it('calls list_columns and returns the board columns', async () => {
		const response = await mcp(
			'POST',
			JSON.stringify({
				jsonrpc: '2.0',
				id: 3,
				method: 'tools/call',
				params: { name: 'list_columns', arguments: {} }
			}),
			authed()
		);
		const body = await response.json();

		expect(response.status).toBe(200);
		expect(body.result.isError).toBeUndefined();
		expect(JSON.parse(body.result.content[0].text)).toEqual([
			'Backlog',
			'To Do',
			'In Progress',
			'Done'
		]);
	});

	it('returns isError for an unknown tool', async () => {
		const response = await mcp(
			'POST',
			JSON.stringify({
				jsonrpc: '2.0',
				id: 4,
				method: 'tools/call',
				params: { name: 'nope', arguments: {} }
			}),
			authed()
		);
		const body = await response.json();

		expect(response.status).toBe(200);
		expect(body.result.isError).toBe(true);
		expect(body.result.content[0].text).toBe('Unknown tool: nope');
	});

	it('notifies board listeners when a task is created and deleted', async () => {
		const seen: string[] = [];
		const unsubscribe = subscribeToTaskChanges('user-1', () => seen.push('changed'));

		try {
			const created = await mcp(
				'POST',
				JSON.stringify({
					jsonrpc: '2.0',
					id: 5,
					method: 'tools/call',
					params: {
						name: 'create_task',
						arguments: { title: 'Ship /mcp', column: 'To Do' }
					}
				}),
				authed()
			);
			const createdBody = await created.json();
			expect(created.status).toBe(200);
			expect(createdBody.result.isError).toBeUndefined();
			const task = JSON.parse(createdBody.result.content[0].text) as TaskDoc;
			expect(task.user_id).toBe('user-1');
			expect(task.column).toBe('To Do');

			const deleted = await mcp(
				'POST',
				JSON.stringify({
					jsonrpc: '2.0',
					id: 6,
					method: 'tools/call',
					params: { name: 'delete_task', arguments: { id: task._id } }
				}),
				authed()
			);
			const deletedBody = await deleted.json();
			expect(deleted.status).toBe(200);
			expect(deletedBody.result.content[0].text).toBe('Task deleted successfully');
			expect(dbState.tasks).toHaveLength(0);
			expect(seen).toEqual(['changed', 'changed']);
		} finally {
			unsubscribe();
		}
	});

	it('returns one JSON array for a JSON-RPC batch', async () => {
		const response = await mcp(
			'POST',
			JSON.stringify([
				{ jsonrpc: '2.0', id: 7, method: 'tools/list' },
				{
					jsonrpc: '2.0',
					id: 8,
					method: 'tools/call',
					params: { name: 'list_columns', arguments: {} }
				}
			]),
			authed()
		);
		const body = await response.json();

		expect(response.status).toBe(200);
		expect(Array.isArray(body)).toBe(true);
		expect(body).toHaveLength(2);
		expect(body[0].result.tools).toHaveLength(8);
		expect(JSON.parse(body[1].result.content[0].text)).toContain('Backlog');
	});

	it('rejects a missing event-stream Accept with 406 after auth', async () => {
		const response = await mcp('POST', INIT, {
			Authorization: 'Bearer good-key',
			Accept: 'application/json',
			'Content-Type': 'application/json'
		});
		const body = await response.json();

		expect(response.status).toBe(406);
		expect(body.error.code).toBe(-32000);
		expect(primaryKey()?.last_used).not.toBeNull();
	});

	it('rejects a non-JSON content type with 415', async () => {
		const response = await mcp('POST', '<x/>', {
			Authorization: 'Bearer good-key',
			Accept: ACCEPT,
			'Content-Type': 'application/xml'
		});
		const body = await response.json();

		expect(response.status).toBe(415);
		expect(body.error.code).toBe(-32000);
	});

	it('rejects malformed JSON with -32700', async () => {
		const response = await mcp('POST', '{not json', authed());
		const body = await response.json();

		expect(response.status).toBe(400);
		expect(body.error.code).toBe(-32700);
	});

	it('rejects an unsupported protocol version header', async () => {
		const response = await mcp(
			'POST',
			JSON.stringify({ jsonrpc: '2.0', id: 9, method: 'tools/list' }),
			authed({ 'Mcp-Protocol-Version': '1999-01-01' })
		);
		const body = await response.json();

		expect(response.status).toBe(400);
		expect(body.error.code).toBe(-32000);
		expect(body.error.message).toContain('Unsupported protocol version');
	});

	it('serves 20 parallel tools/list calls from fresh transports', async () => {
		const responses = await Promise.all(
			Array.from({ length: 20 }, (_, id) =>
				mcp('POST', JSON.stringify({ jsonrpc: '2.0', id, method: 'tools/list' }), authed())
			)
		);

		expect(responses.map((response) => response.status)).toEqual(Array(20).fill(200));
		const bodies = await Promise.all(responses.map((response) => response.json()));
		expect(bodies.every((body) => body.result.tools.length === 8)).toBe(true);
	});

	it('returns a JSON-RPC 500 when Mongo is unavailable', async () => {
		dbState.connectError = new Error('server selection timed out');
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			const response = await mcp('POST', INIT, authed());
			const body = await response.json();

			expect(response.status).toBe(500);
			expect(response.headers.get('content-type')).toContain('application/json');
			expect(body).toEqual({
				jsonrpc: '2.0',
				error: { code: -32603, message: 'Internal server error' },
				id: null
			});
			expect(error).toHaveBeenCalled();
			expect(JSON.stringify(error.mock.calls)).not.toContain('good-key');
		} finally {
			error.mockRestore();
		}
	});
});

describe('CSRF hook in front of /mcp', () => {
	it('rejects form content types and lets JSON through', async () => {
		const handle = csrf(
			[],
			[
				'https://appleid.apple.com',
				'http://localhost:5173',
				'http://localhost:5174',
				'https://board-buddy.local.cloud',
				'https://boardbuddy.cloud'
			]
		);

		const blocked = await handle({
			event: {
				request: request('http://localhost/mcp', {
					method: 'POST',
					headers: { 'content-type': 'text/plain', origin: 'https://evil.example' },
					body: 'hello'
				}),
				url: new URL('http://localhost/mcp')
			} as Parameters<Handle>[0]['event'],
			resolve: async () => new Response('should not run')
		});
		expect(blocked.status).toBe(403);
		expect(await blocked.text()).toBe('CSRF token validation failed');

		let resolved = false;
		const allowed = await handle({
			event: {
				request: request('http://localhost/mcp', {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: INIT
				}),
				url: new URL('http://localhost/mcp')
			} as Parameters<Handle>[0]['event'],
			resolve: async () => {
				resolved = true;
				return new Response('ok');
			}
		});
		expect(allowed.status).toBe(200);
		expect(resolved).toBe(true);
	});
});

describe('GET, DELETE, and OPTIONS /mcp', () => {
	it('returns 405 for GET and DELETE without consulting auth', async () => {
		dbState.connectError = new Error('should not connect');

		for (const [method, handler] of [
			['GET', GET],
			['DELETE', DELETE]
		] as const) {
			const response = await handler({
				request: request('http://localhost/mcp', { method })
			} as Parameters<typeof GET>[0]);
			const body = await response.json();

			expect(response.status).toBe(405);
			expect(response.headers.get('allow')).toBe('POST, OPTIONS');
			expect(body.error).toEqual({ code: -32000, message: 'Method not allowed. Use POST.' });
		}
	});

	it('answers OPTIONS with the browser MCP CORS headers', async () => {
		const response = await mcp('OPTIONS', undefined, {}, OPTIONS);

		expect(response.status).toBe(204);
		expect(await response.text()).toBe('');
		expect(response.headers.get('access-control-allow-origin')).toBe('*');
		expect(response.headers.get('access-control-allow-methods')).toBe('POST, GET, DELETE, OPTIONS');
		expect(response.headers.get('access-control-allow-headers')).toBe(
			'Content-Type, Authorization, Accept, Mcp-Protocol-Version, Mcp-Session-Id, Last-Event-ID'
		);
	});

	it('allows the MCP preflight headers from the Express wrapper', () => {
		const serverJs = readFileSync(new URL('../../../server.js', import.meta.url), 'utf8');

		expect(serverJs).toContain(
			"'Content-Type, Authorization, Accept, Mcp-Protocol-Version, Mcp-Session-Id, Last-Event-ID'"
		);
		expect(serverJs).toContain("res.setHeader('Access-Control-Expose-Headers', 'Mcp-Session-Id');");
		expect(serverJs).toContain("if (req.method === 'OPTIONS')");
		expect(serverJs).toContain('return res.sendStatus(200);');
	});
});

describe('legacy /mcp/sse and /mcp/message', () => {
	it('keeps the original missing-key 401, without WWW-Authenticate', async () => {
		const response = await sseGET({
			request: request('http://localhost/mcp/sse')
		} as Parameters<typeof sseGET>[0]);

		expect(response.status).toBe(401);
		expect(response.headers.get('content-type')).toBe('application/json');
		expect(response.headers.get('www-authenticate')).toBeNull();
		expect(await response.json()).toEqual({ error: 'Missing API key' });
	});

	it('keeps the original invalid-key 401', async () => {
		const response = await sseGET({
			request: request('http://localhost/mcp/sse', {
				headers: { Authorization: 'Bearer nope' }
			})
		} as Parameters<typeof sseGET>[0]);

		expect(response.status).toBe(401);
		expect(response.headers.get('www-authenticate')).toBeNull();
		expect(await response.json()).toEqual({ error: 'Invalid API key' });
		expect(primaryKey()?.last_used).toBeNull();
	});

	it('still opens an SSE session and posts through /mcp/message', async () => {
		const response = await sseGET({
			request: request('http://localhost/mcp/sse', {
				headers: { Authorization: 'Bearer good-key' }
			})
		} as Parameters<typeof sseGET>[0]);

		expect(response.status).toBe(200);
		expect(response.headers.get('content-type')).toBe('text/event-stream');
		expect(response.headers.get('cache-control')).toBe('no-cache');

		const reader = response.body?.getReader();
		expect(reader).toBeTruthy();

		try {
			const first = await reader?.read();
			const frame = new TextDecoder().decode(first?.value);
			const sessionId = frame.match(/sessionId=([0-9a-f-]{36})/)?.[1];

			expect(frame).toBe(`event: endpoint\ndata: /mcp/message?sessionId=${sessionId}\n\n`);
			expect(sessionId).toBeTruthy();
			expect(mcpSessions.has(sessionId as string)).toBe(true);
			expect(mcpSessions.get(sessionId as string)?.userId).toBe('user-1');
			expect(primaryKey()?.last_used).not.toBeNull();

			const posted = await messagePOST({
				request: request(`http://localhost/mcp/message?sessionId=${sessionId}`, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })
				}),
				url: new URL(`http://localhost/mcp/message?sessionId=${sessionId}`)
			} as Parameters<typeof messagePOST>[0]);

			expect(posted.status).toBe(202);
			expect(await posted.text()).toBe('');
		} finally {
			await reader?.cancel();
		}

		expect(mcpSessions.size).toBe(0);
	});

	it('still returns 404 when the SSE session is missing', async () => {
		const response = await messagePOST({
			request: request('http://localhost/mcp/message?sessionId=missing', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })
			}),
			url: new URL('http://localhost/mcp/message?sessionId=missing')
		} as Parameters<typeof messagePOST>[0]);

		expect(response.status).toBe(404);
		expect(response.headers.get('content-type')).toBe('application/json');
		expect(await response.json()).toEqual({ error: 'Session not found' });
	});

	it('blocks an expired trial on the SSE gate with the same paywall body', async () => {
		dbState.users[0] = {
			_id: 'user-1',
			createdDate: Date.now() - TRIAL_MS - 1,
			role: 'trial',
			emailVerified: true
		};

		const response = await sseGET({
			request: request('http://localhost/mcp/sse', {
				headers: { Authorization: `Bearer ${PRIMARY_SECRET}` }
			})
		} as Parameters<typeof sseGET>[0]);

		expect(response.status).toBe(402);
		expect(response.headers.get('content-type')).toBe('application/json');
		expect(await response.json()).toEqual({ error: TRIAL_ENDED_MESSAGE });
		expect(mcpSessions.size).toBe(0);
		expect(primaryKey()?.last_used).toBeNull();
	});

	it('closes an SSE session with a JSON-RPC 402 once the trial ends', async () => {
		const opened = await sseGET({
			request: request('http://localhost/mcp/sse', {
				headers: { Authorization: `Bearer ${PRIMARY_SECRET}` }
			})
		} as Parameters<typeof sseGET>[0]);
		const reader = opened.body?.getReader();
		const first = await reader?.read();
		const sessionId = new TextDecoder()
			.decode(first?.value)
			.match(/sessionId=([0-9a-f-]{36})/)?.[1];
		expect(sessionId).toBeTruthy();

		dbState.users[0] = {
			_id: 'user-1',
			createdDate: Date.now() - TRIAL_MS - 1,
			role: 'trial',
			emailVerified: true
		};

		try {
			const posted = await messagePOST({
				request: request(`http://localhost/mcp/message?sessionId=${sessionId}`, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ jsonrpc: '2.0', id: 9, method: 'tools/list' })
				}),
				url: new URL(`http://localhost/mcp/message?sessionId=${sessionId}`)
			} as Parameters<typeof messagePOST>[0]);

			expect(posted.status).toBe(402);
			expect(await posted.json()).toEqual({
				jsonrpc: '2.0',
				id: null,
				error: { code: -32000, message: TRIAL_ENDED_MESSAGE }
			});
			expect(mcpSessions.has(sessionId as string)).toBe(false);
		} finally {
			await reader?.cancel();
		}
	});

	it('keeps the legacy message preflight headers', async () => {
		const response = await messageOPTIONS({
			request: request('http://localhost/mcp/message', { method: 'OPTIONS' })
		} as Parameters<typeof messageOPTIONS>[0]);

		expect(response.status).toBe(200);
		expect(response.headers.get('access-control-allow-origin')).toBe('*');
		expect(response.headers.get('access-control-allow-methods')).toBe('POST, OPTIONS');
		expect(response.headers.get('access-control-allow-headers')).toBe(
			'Content-Type, Authorization'
		);
	});
});
