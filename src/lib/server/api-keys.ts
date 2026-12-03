import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { Collection, Document } from 'mongodb';
import { idVariants } from '$lib/server/ids';

export interface ApiKeyDoc {
	_id: string;
	user_id: string;
	name: string;
	prefix?: string | null;
	key_hash?: string | null;
	created_at: number;
	last_used: number | null;
}

export interface ApiKeyCollection {
	findOne(filter: Record<string, unknown>): Promise<ApiKeyDoc | null>;
	insertOne(doc: ApiKeyDoc): Promise<unknown>;
	deleteOne(filter: Record<string, unknown>): Promise<unknown>;
	updateOne(
		filter: Record<string, unknown>,
		update: { $set: Record<string, unknown> }
	): Promise<unknown>;
	find(filter: Record<string, unknown>): { toArray(): Promise<ApiKeyDoc[]> };
}

/** Mongo's collection types are invariant; the runtime documents use string ids. */
export function asApiKeyStore(collection: Collection<Document>) {
	return collection as unknown as ApiKeyCollection;
}

/** SHA-256 hex of the raw key. UTF-8 in, hex out. */
export function hashApiKey(key: string) {
	return createHash('sha256').update(key, 'utf8').digest('hex');
}

export function apiKeyPrefix(key: string) {
	return key.slice(0, 8);
}

/** `bb_` plus 32 random bytes (64 hex chars). The raw value is shown once. */
export function buildNewApiKey(userId: string, name: string, now = Date.now()) {
	const key = `bb_${randomBytes(32).toString('hex')}`;
	const doc: ApiKeyDoc = {
		_id: randomUUID(),
		user_id: String(userId),
		name,
		prefix: apiKeyPrefix(key),
		key_hash: hashApiKey(key),
		created_at: now,
		last_used: null
	};

	return { key, doc };
}

export function toPublicApiKey(doc: ApiKeyDoc) {
	return {
		id: String(doc._id),
		name: doc.name,
		prefix: doc.prefix ?? null,
		created_at: doc.created_at,
		last_used: doc.last_used ?? null
	};
}

function isLegacyPlaintextKey(doc: ApiKeyDoc) {
	return !doc.key_hash && typeof doc._id === 'string';
}

/**
 * Rewrite a plaintext `_id` key in place: new document id, hash at rest, plaintext removed.
 * The caller's raw key keeps working via `key_hash`.
 */
export async function migrateLegacyApiKey(
	collection: ApiKeyCollection,
	legacy: ApiKeyDoc,
	presentedKey: string
) {
	const key_hash = hashApiKey(presentedKey);
	const existing = await collection.findOne({ key_hash });
	if (existing) {
		await collection.deleteOne({ _id: legacy._id });
		return existing;
	}

	const doc: ApiKeyDoc = {
		_id: randomUUID(),
		user_id: String(legacy.user_id),
		name: legacy.name,
		prefix: apiKeyPrefix(presentedKey),
		key_hash,
		created_at: legacy.created_at ?? Date.now(),
		last_used: legacy.last_used ?? null
	};

	await collection.insertOne(doc);
	await collection.deleteOne({ _id: legacy._id });
	return doc;
}

/**
 * Dual-read: hashed keys first, then legacy plaintext `_id`.
 * A document id that is not the secret never authenticates, even if someone passes that id.
 */
export async function findApiKeyBySecret(collection: ApiKeyCollection, presentedKey: string) {
	if (!presentedKey) return null;

	const key_hash = hashApiKey(presentedKey);
	const hashed = await collection.findOne({ key_hash });
	if (hashed) return hashed;

	const legacy = await collection.findOne({ _id: presentedKey });
	if (!legacy || !isLegacyPlaintextKey(legacy)) return null;

	return migrateLegacyApiKey(collection, legacy, presentedKey);
}

export async function touchApiKey(collection: ApiKeyCollection, doc: ApiKeyDoc, now = Date.now()) {
	await collection.updateOne({ _id: doc._id }, { $set: { last_used: now } });
	return now;
}

/** List keys for settings. Legacy plaintext rows are migrated so the raw key is never returned. */
export async function listApiKeys(collection: ApiKeyCollection, userId: string) {
	const docs = await collection.find({ user_id: String(userId) }).toArray();
	const listed = [];

	for (const doc of docs) {
		if (isLegacyPlaintextKey(doc)) {
			const migrated = await migrateLegacyApiKey(collection, doc, doc._id);
			listed.push(toPublicApiKey(migrated));
		} else {
			listed.push(toPublicApiKey(doc));
		}
	}

	return listed;
}

/** Revoke by document id or, for a caller that still has the secret, by its hash. */
export async function deleteApiKey(collection: ApiKeyCollection, userId: string, keyId: string) {
	return collection.deleteOne({
		user_id: { $in: idVariants(userId) },
		$or: [{ _id: keyId }, { key_hash: hashApiKey(keyId) }]
	});
}
