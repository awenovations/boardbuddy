import type { RequestHandler } from './$types';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { notifyTasksChanged } from '$lib/server/task-events';
import { authenticateMcpRequest } from '$lib/server/mcp-auth';
import { createMcpServer } from '../../../mcp/index.js';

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
		const auth = await authenticateMcpRequest(request);
		if (auth instanceof Response) return auth;

		// Stateless: the SDK throws if one transport handles a second request.
		const server = createMcpServer(auth.userId, auth.client, () => notifyTasksChanged(auth.userId));
		const transport = new WebStandardStreamableHTTPServerTransport({
			sessionIdGenerator: undefined,
			enableJsonResponse: true
		});
		await server.connect(transport);

		try {
			return await transport.handleRequest(request);
		} finally {
			// JSON mode materializes the Response before this resolves.
			await server.close().catch(() => {});
		}
	} catch (err) {
		console.error('MCP /mcp error', err);
		return jsonRpcError(500, -32603, 'Internal server error');
	}
};

// Stateless server: no standalone SSE stream (GET) and no session to terminate (DELETE).
const methodNotAllowed: RequestHandler = () =>
	jsonRpcError(405, -32000, 'Method not allowed. Use POST.', { Allow: 'POST, OPTIONS' });

export const GET = methodNotAllowed;
export const DELETE = methodNotAllowed;

// server.js already answers OPTIONS in production; this covers `vite dev`.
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
