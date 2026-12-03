import { json } from '@sveltejs/kit';
import mongoDbClient from '$lib/db/mongo';
import type { RequestEvent } from './$types';
import { findUserSession, findUserCollectionBySession } from '$lib/helpers/api';
import { asApiKeyStore, buildNewApiKey, deleteApiKey, listApiKeys } from '$lib/server/api-keys';
import { expiredTrialResponse } from '$lib/server/entitlements';

export async function GET({ cookies, params }: RequestEvent) {
	const session = await findUserSession(cookies);
	if (!session) return new Response(JSON.stringify({ message: 'Forbidden' }), { status: 403 });

	const user = await findUserCollectionBySession(session);
	if (!user || `${user._id}` !== params.id) {
		return new Response(JSON.stringify({ message: 'Forbidden' }), { status: 403 });
	}

	const db = (await mongoDbClient).db();
	const keys = await listApiKeys(asApiKeyStore(db.collection('api_keys')), `${user._id}`);

	return json(keys);
}

export async function POST({ cookies, params, request }: RequestEvent) {
	const session = await findUserSession(cookies);
	if (!session) return new Response(JSON.stringify({ message: 'Forbidden' }), { status: 403 });

	const user = await findUserCollectionBySession(session);
	if (!user || `${user._id}` !== params.id) {
		return new Response(JSON.stringify({ message: 'Forbidden' }), { status: 403 });
	}

	const blocked = expiredTrialResponse(user);
	if (blocked) return blocked;

	const body = await request.json();
	if (!body.name?.trim()) {
		return new Response(JSON.stringify({ message: 'Key name is required' }), { status: 400 });
	}

	const { key, doc } = buildNewApiKey(`${user._id}`, body.name.trim());

	const db = (await mongoDbClient).db();
	await asApiKeyStore(db.collection('api_keys')).insertOne(doc);

	return json(
		{ key, id: doc._id, name: doc.name, prefix: doc.prefix, created_at: doc.created_at },
		{ status: 201 }
	);
}

export async function DELETE({ cookies, params, request }: RequestEvent) {
	const session = await findUserSession(cookies);
	if (!session) return new Response(JSON.stringify({ message: 'Forbidden' }), { status: 403 });

	const user = await findUserCollectionBySession(session);
	if (!user || `${user._id}` !== params.id) {
		return new Response(JSON.stringify({ message: 'Forbidden' }), { status: 403 });
	}

	const body = await request.json();
	if (!body.key_id) {
		return new Response(JSON.stringify({ message: 'key_id is required' }), { status: 400 });
	}

	const db = (await mongoDbClient).db();
	await deleteApiKey(asApiKeyStore(db.collection('api_keys')), `${user._id}`, body.key_id);

	return new Response(null, { status: 204 });
}
