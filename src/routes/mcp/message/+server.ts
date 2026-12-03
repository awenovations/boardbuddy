import type { RequestHandler } from './$types';
import mongoDbClient from '$lib/db/mongo';
import { mcpSessions } from '$lib/mcp-sessions.js';
import { asApiKeyStore, findApiKeyBySecret } from '$lib/server/api-keys';
import {
	decideUserAccess,
	jsonBody,
	toAccessUser,
	trialEndedJsonRpc
} from '$lib/server/entitlements';
import { findUserById } from '$lib/server/ids';

async function closeSession(sessionId: string) {
	const record = mcpSessions.get(sessionId);
	mcpSessions.delete(sessionId);
	try {
		await record?.transport.close();
	} catch {
		mcpSessions.delete(sessionId);
	}
}

export const POST: RequestHandler = async ({ request, url }) => {
	const sessionId = url.searchParams.get('sessionId');
	const record = sessionId ? mcpSessions.get(sessionId) : undefined;

	if (!sessionId || !record) {
		return jsonBody({ error: 'Session not found' }, 404);
	}

	const db = (await mongoDbClient).db();
	const authorization = request.headers.get('authorization');
	if (authorization !== null) {
		const apiKey = authorization.replace(/^Bearer\s+/i, '').trim();
		if (!apiKey) {
			return jsonBody({ error: 'Missing API key' }, 401);
		}

		const keyDoc = await findApiKeyBySecret(asApiKeyStore(db.collection('api_keys')), apiKey);
		if (!keyDoc || String(keyDoc.user_id) !== record.userId) {
			await closeSession(sessionId);
			return jsonBody({ error: 'Invalid API key' }, 401);
		}
	}

	const user = await findUserById(db.collection('users'), record.userId);
	const access = decideUserAccess(toAccessUser(user));
	if (!access.ok) {
		await closeSession(sessionId);
		if (access.status === 402) {
			return jsonBody(trialEndedJsonRpc(null), 402);
		}
		return jsonBody(access.body, access.status);
	}

	let message: unknown;
	try {
		message = await request.json();
	} catch {
		return jsonBody({ error: 'Invalid JSON' }, 400);
	}

	record.transport.onmessage?.(message);

	return new Response(null, { status: 202 });
};

export const OPTIONS: RequestHandler = () =>
	new Response(null, {
		headers: {
			'Access-Control-Allow-Origin': '*',
			'Access-Control-Allow-Methods': 'POST, OPTIONS',
			'Access-Control-Allow-Headers': 'Content-Type, Authorization'
		}
	});
