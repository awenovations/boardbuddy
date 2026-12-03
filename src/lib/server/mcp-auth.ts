import mongoDbClient from '$lib/db/mongo';
import type { MongoClient } from 'mongodb';
import { asApiKeyStore, findApiKeyBySecret, touchApiKey } from '$lib/server/api-keys';
import { decideUserAccess, toAccessUser } from '$lib/server/entitlements';
import { findUserById } from '$lib/server/ids';

export interface McpAuth {
	userId: string;
	client: MongoClient;
}

/**
 * Bearer API-key auth for Streamable HTTP `/mcp`.
 * Parsing matches `/mcp/sse` (a bare key without `Bearer ` is accepted).
 * Lookup is the shared dual-read (`findApiKeyBySecret`), then the same
 * unverified-email and trial paywall decision as the SSE route.
 * `last_used` is stamped only after access is granted.
 */
export async function authenticateMcpRequest(request: Request): Promise<McpAuth | Response> {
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

function denied(status: number, body: Record<string, unknown>) {
	const headers: Record<string, string> = { 'Content-Type': 'application/json' };
	if (status === 401) {
		headers['WWW-Authenticate'] = 'Bearer realm="boardbuddy"';
	}
	return new Response(JSON.stringify(body), { status, headers });
}
