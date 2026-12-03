import type { RequestHandler } from './$types';
import mongoDbClient from '$lib/db/mongo';
import { mcpSessions, type McpTransport } from '$lib/mcp-sessions.js';
import { asApiKeyStore, findApiKeyBySecret, touchApiKey } from '$lib/server/api-keys';
import { decideUserAccess, jsonBody, toAccessUser } from '$lib/server/entitlements';
import { findUserById } from '$lib/server/ids';
import { notifyTasksChanged } from '$lib/server/task-events';
import { createMcpServer } from '../../../../mcp/index.js';

export const GET: RequestHandler = async ({ request }) => {
	const apiKey = request.headers.get('authorization')?.replace('Bearer ', '').trim();

	if (!apiKey) {
		return jsonBody({ error: 'Missing API key' }, 401);
	}

	const db = (await mongoDbClient).db();
	const keys = asApiKeyStore(db.collection('api_keys'));
	const keyDoc = await findApiKeyBySecret(keys, apiKey);

	if (!keyDoc) {
		return jsonBody({ error: 'Invalid API key' }, 401);
	}

	const user = await findUserById(db.collection('users'), keyDoc.user_id);
	const access = decideUserAccess(toAccessUser(user));
	if (!access.ok) {
		return jsonBody(access.body, access.status);
	}

	await touchApiKey(keys, keyDoc);

	const sessionId = crypto.randomUUID();
	const encoder = new TextEncoder();
	const client = await mongoDbClient;
	const userId = String(keyDoc.user_id);

	let heartbeat: ReturnType<typeof setInterval>;

	const stream = new ReadableStream({
		async start(controller) {
			const enqueue = (text: string) => controller.enqueue(encoder.encode(text));

			heartbeat = setInterval(() => {
				try {
					enqueue(': heartbeat\n\n');
				} catch {
					clearInterval(heartbeat);
				}
			}, 30_000);

			const transport: McpTransport = {
				onmessage: undefined,
				onclose: undefined,
				onerror: undefined,

				async start() {
					enqueue(`event: endpoint\ndata: /mcp/message?sessionId=${sessionId}\n\n`);
				},

				async send(message: unknown) {
					enqueue(`data: ${JSON.stringify(message)}\n\n`);
				},

				async close() {
					clearInterval(heartbeat);
					mcpSessions.delete(sessionId);
					try {
						controller.close();
					} catch {
						/* already cancelled */
					}
				}
			} as McpTransport & {
				start: () => Promise<void>;
				onclose?: () => void;
				onerror?: (e: Error) => void;
			};

			const server = createMcpServer(userId, client, () => notifyTasksChanged(userId));
			await server.connect(transport as never);

			mcpSessions.set(sessionId, { transport, userId });
		},

		cancel() {
			clearInterval(heartbeat);
			mcpSessions.delete(sessionId);
		}
	});

	return new Response(stream, {
		headers: {
			'Content-Type': 'text/event-stream',
			'Cache-Control': 'no-cache',
			Connection: 'keep-alive',
			'Access-Control-Allow-Origin': '*'
		}
	});
};
