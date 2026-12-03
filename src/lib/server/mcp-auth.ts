import mongoDbClient from '$lib/db/mongo';
import type { MongoClient } from 'mongodb';

export interface McpAuth {
	userId: string;
	client: MongoClient;
}

interface ApiKeyDoc {
	_id: string;
	user_id: string;
	last_used?: number | null;
}

const unauthorized = (error: string) =>
	new Response(JSON.stringify({ error }), {
		status: 401,
		headers: {
			'Content-Type': 'application/json',
			'WWW-Authenticate': 'Bearer realm="boardbuddy"'
		}
	});

/**
 * Bearer API-key auth for Streamable HTTP `/mcp`.
 * Parsing and JSON bodies match `/mcp/sse` (a bare key without `Bearer ` is accepted).
 * The legacy SSE route keeps its inline copy so its 401 headers stay unchanged.
 * Paywall and key-hash checks belong in this helper so both transports pick them up.
 */
export async function authenticateMcpRequest(request: Request): Promise<McpAuth | Response> {
	const apiKey = request.headers.get('authorization')?.replace('Bearer ', '').trim();
	if (!apiKey) return unauthorized('Missing API key');

	const client = await mongoDbClient;
	const db = client.db();
	const keys = db.collection<ApiKeyDoc>('api_keys');
	const keyDoc = await keys.findOne({ _id: apiKey });
	if (!keyDoc) return unauthorized('Invalid API key');

	await keys.updateOne({ _id: apiKey }, { $set: { last_used: Date.now() } });
	return { userId: keyDoc.user_id, client };
}
