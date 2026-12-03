import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
	type ApiKeyDoc,
	buildNewApiKey,
	deleteApiKey,
	findApiKeyBySecret,
	hashApiKey,
	listApiKeys
} from './api-keys';

function memoryKeys(seed: ApiKeyDoc[] = []) {
	const docs = seed.map((doc) => ({ ...doc }));
	const matches = (doc: ApiKeyDoc, filter: Record<string, unknown>): boolean => {
		if (filter.$or && Array.isArray(filter.$or)) {
			const { $or, ...rest } = filter;
			if (!matches(doc, rest)) return false;
			return $or.some((branch) => matches(doc, branch as Record<string, unknown>));
		}
		return Object.entries(filter).every(([key, value]) => {
			if (value && typeof value === 'object' && '$in' in (value as object)) {
				return (value as { $in: unknown[] }).$in
					.map(String)
					.includes(String(doc[key as keyof ApiKeyDoc]));
			}
			return doc[key as keyof ApiKeyDoc] === value;
		});
	};

	return {
		docs,
		async findOne(filter: Record<string, unknown>) {
			return docs.find((doc) => matches(doc, filter)) ?? null;
		},
		async insertOne(doc: ApiKeyDoc) {
			docs.push({ ...doc });
		},
		async deleteOne(filter: Record<string, unknown>) {
			const index = docs.findIndex((doc) => matches(doc, filter));
			if (index >= 0) docs.splice(index, 1);
		},
		async updateOne(filter: Record<string, unknown>, update: { $set: Partial<ApiKeyDoc> }) {
			const doc = docs.find((candidate) => matches(candidate, filter));
			if (doc) Object.assign(doc, update.$set);
		},
		find(filter: Record<string, unknown>) {
			return {
				async toArray() {
					return docs.filter((doc) => matches(doc, filter)).map((doc) => ({ ...doc }));
				}
			};
		}
	};
}

describe('api key hashing', () => {
	it('hashes with sha256 hex and never stores the raw secret', () => {
		expect(hashApiKey('abc')).toBe(createHash('sha256').update('abc', 'utf8').digest('hex'));
		const { key, doc } = buildNewApiKey('user-1', 'Claude', 50);
		expect(key.startsWith('bb_')).toBe(true);
		expect(key.length).toBeGreaterThanOrEqual(32);
		expect(doc._id).not.toBe(key);
		expect(doc.prefix).toBe(key.slice(0, 8));
		expect(doc.key_hash).toBe(hashApiKey(key));
		expect(JSON.stringify(doc)).not.toContain(key.slice(8));
	});

	it('authenticates a hashed key and rejects the document id', async () => {
		const { key, doc } = buildNewApiKey('user-1', 'desktop');
		const collection = memoryKeys([doc]);
		expect((await findApiKeyBySecret(collection, key))?._id).toBe(doc._id);
		expect(await findApiKeyBySecret(collection, doc._id)).toBeNull();
		expect(await findApiKeyBySecret(collection, 'missing')).toBeNull();
	});

	it('keeps a legacy plaintext key working and stops storing that plaintext', async () => {
		const raw = '6f1b9c3e-1a2b-4c5d-9e8f-001122334455';
		const collection = memoryKeys([
			{ _id: raw, user_id: 'user-1', name: 'legacy', created_at: 5, last_used: 9 }
		]);

		const found = await findApiKeyBySecret(collection, raw);
		expect(found?.key_hash).toBe(hashApiKey(raw));
		expect(found?.prefix).toBe(raw.slice(0, 8));
		expect(found?._id).not.toBe(raw);
		expect(collection.docs.some((doc) => doc._id === raw)).toBe(false);

		const again = await findApiKeyBySecret(collection, raw);
		expect(again?._id).toBe(found?._id);
		expect(collection.docs).toHaveLength(1);
	});

	it('lists a prefix and id, never the raw key or hash', async () => {
		const raw = 'legacy-plaintext-key';
		const collection = memoryKeys([
			{ _id: raw, user_id: 'user-1', name: 'legacy', created_at: 5, last_used: null }
		]);
		const listed = await listApiKeys(collection, 'user-1');
		expect(listed).toHaveLength(1);
		expect(listed[0].prefix).toBe(raw.slice(0, 8));
		expect(listed[0].id).not.toBe(raw);
		expect(JSON.stringify(listed)).not.toContain(raw);
		expect(JSON.stringify(listed)).not.toContain('key_hash');
	});

	it('revokes by document id or by the raw secret', async () => {
		const { key, doc } = buildNewApiKey('user-1', 'phone');
		const collection = memoryKeys([doc]);
		await deleteApiKey(collection, 'user-1', key);
		expect(collection.docs).toHaveLength(0);

		const second = buildNewApiKey('user-1', 'laptop');
		collection.docs.push(second.doc);
		await deleteApiKey(collection, 'user-1', second.doc._id);
		expect(collection.docs).toHaveLength(0);
	});
});
