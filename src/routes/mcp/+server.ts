import type { RequestHandler } from './$types';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import mongoDbClient from '$lib/db/mongo';
import { asApiKeyStore, findApiKeyBySecret, touchApiKey } from '$lib/server/api-keys';
import { decideUserAccess, jsonBody, toAccessUser } from '$lib/server/entitlements';
import { findUserById } from '$lib/server/ids';
import { notifyTasksChanged } from '$lib/server/task-events';
import { createMcpServer } from '../../../mcp/index.js';

function denied(status: number, body: Record<string, unknown>) {
	const response = jsonBody(body, status);
	if (status === 401) response.headers.set('WWW-Authenticate', 'Bearer realm="boardbuddy"');
	return response;
}

async function authenticate(request: Request) {
	const apiKey = request.headers.get('authorization')?.replace('Bearer ', '').trim();
	if (!apiKey) return denied(401, { error: 'Missing API key' });

	const client = await mongoDbClient;
	const db = client.db();
	const keys = asApiKeyStore(db.collection('api_keys'));
	const keyDoc = await findApiKeyBySecret(keys, apiKey);
	if (!keyDoc) return denied(401, { error: 'Invalid API key' });

	const user = await findUserById(db.collection('users'), keyDoc.user_id);
	const access = decideUserAccess(toAccessUser(user));
	if (!access.ok) return denied(access.status, access.body);

	await touchApiKey(keys, keyDoc);
	return { userId: String(keyDoc.user_id), client };
}

const jsonRpcError = (
	status: number,
	code: number,
	message: string,
	headers: Record<string, string> = {}
) =>
	new Response(JSON.stringify({ jsonrpc: '2.0', error: { code, message }, id: null }), {
		status,
		headers: { 'Content-Type': 'application/json', ...headers }
	});

export const POST: RequestHandler = async ({ request }) => {
	try {
		const auth = await authenticate(request);
		if (auth instanceof Response) return auth;

		const server = createMcpServer(auth.userId, auth.client, () => notifyTasksChanged(auth.userId));
		const transport = new WebStandardStreamableHTTPServerTransport({
			sessionIdGenerator: undefined,
			enableJsonResponse: true
		});
		await server.connect(transport);
		try {
			return await transport.handleRequest(request);
		} finally {
			await server.close().catch(() => {});
		}
	} catch (err) {
		console.error('MCP /mcp error', err);
		return jsonRpcError(500, -32603, 'Internal server error');
	}
};

const methodNotAllowed: RequestHandler = () =>
	jsonRpcError(405, -32000, 'Method not allowed. Use POST.', { Allow: 'POST, OPTIONS' });

export const GET = methodNotAllowed;
export const DELETE = methodNotAllowed;

export const OPTIONS: RequestHandler = () =>
	new Response(null, {
		status: 204,
		headers: {
			'Access-Control-Allow-Origin': '*',
			'Access-Control-Allow-Methods': 'POST, GET, DELETE, OPTIONS',
			'Access-Control-Allow-Headers':
				'Content-Type, Authorization, Accept, Mcp-Protocol-Version, Mcp-Session-Id, Last-Event-ID'
		}
	});
