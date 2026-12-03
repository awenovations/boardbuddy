/**
 * Tiny in-memory Mongo stand-in for lifecycle tests.
 * Unique indexes are enforced synchronously inside insertOne so parallel claims cannot both win.
 */

type Doc = Record<string, unknown>;

interface UniqueIndex {
	keys: string[];
}

function valueAt(doc: Doc, key: string) {
	return doc[key];
}

function asNumber(value: unknown) {
	if (value instanceof Date) return value.getTime();
	if (typeof value === 'number' && Number.isFinite(value)) return value;
	return null;
}

function matches(doc: Doc, filter: Record<string, unknown> | undefined): boolean {
	if (!filter) return true;
	for (const [key, expected] of Object.entries(filter)) {
		if (key === '$or' && Array.isArray(expected)) {
			if (!expected.some((entry) => matches(doc, entry as Record<string, unknown>))) return false;
			continue;
		}

		const value = valueAt(doc, key);
		if (
			expected &&
			typeof expected === 'object' &&
			!(expected instanceof Date) &&
			!Array.isArray(expected)
		) {
			const ops = expected as Record<string, unknown>;
			if ('$in' in ops) {
				const list = ops.$in as unknown[];
				if (!list.some((item) => item === value || `${item}` === `${value}`)) return false;
			}
			if ('$nin' in ops && (ops.$nin as unknown[]).includes(value)) return false;
			if ('$ne' in ops && value === ops.$ne) return false;
			if ('$exists' in ops && (value !== undefined) !== ops.$exists) return false;
			if ('$regex' in ops) {
				if (typeof value !== 'string' || !new RegExp(String(ops.$regex)).test(value)) return false;
			}
			if ('$gte' in ops || '$gt' in ops || '$lt' in ops || '$lte' in ops) {
				const left = asNumber(value);
				if (left == null) return false;
				if ('$gte' in ops && left < (asNumber(ops.$gte) ?? 0)) return false;
				if ('$gt' in ops && left <= (asNumber(ops.$gt) ?? 0)) return false;
				if ('$lt' in ops && left >= (asNumber(ops.$lt) ?? 0)) return false;
				if ('$lte' in ops && left > (asNumber(ops.$lte) ?? 0)) return false;
			}
			continue;
		}

		if (value !== expected && `${value}` !== `${expected}`) return false;
	}
	return true;
}

function project(doc: Doc, projection?: Record<string, number>) {
	if (!projection) return { ...doc };
	const out: Doc = {};
	for (const [key, include] of Object.entries(projection)) {
		if (include) out[key] = doc[key];
	}
	return out;
}

function applyUpdate(doc: Doc, update: { $set?: Doc; $inc?: Record<string, number> }) {
	if (update.$set) Object.assign(doc, update.$set);
	if (update.$inc) {
		for (const [key, amount] of Object.entries(update.$inc)) {
			doc[key] = Number(doc[key] ?? 0) + amount;
		}
	}
}

class MemoryCollection {
	docs: Doc[] = [];
	private unique: UniqueIndex[] = [];

	async createIndex(spec: Record<string, number>, options?: { unique?: boolean }) {
		if (options?.unique) this.unique.push({ keys: Object.keys(spec) });
	}

	async insertOne(doc: Doc) {
		for (const index of this.unique) {
			const conflict = this.docs.some((existing) =>
				index.keys.every((key) => existing[key] === doc[key])
			);
			if (conflict) {
				const error = new Error('E11000 duplicate key') as Error & { code: number };
				error.code = 11000;
				throw error;
			}
		}
		const stored = { ...doc };
		if (stored._id == null) stored._id = `mem-${this.docs.length + 1}`;
		this.docs.push(stored);
		return { insertedId: stored._id };
	}

	async findOne(filter: Record<string, unknown>) {
		return this.docs.find((doc) => matches(doc, filter)) ?? null;
	}

	find(filter: Record<string, unknown>, options?: { projection?: Record<string, number> }) {
		const matched = () => this.docs.filter((doc) => matches(doc, filter));
		const cursor = {
			_limit: Number.POSITIVE_INFINITY,
			limit(max: number) {
				cursor._limit = max;
				return cursor;
			},
			async toArray() {
				return matched()
					.slice(0, cursor._limit)
					.map((doc) => project(doc, options?.projection));
			}
		};
		return cursor;
	}

	async updateOne(
		filter: Record<string, unknown>,
		update: { $set?: Doc; $inc?: Record<string, number>; $setOnInsert?: Doc },
		options?: { upsert?: boolean }
	) {
		const doc = this.docs.find((candidate) => matches(candidate, filter));
		if (!doc) {
			if (!options?.upsert) return { matchedCount: 0, modifiedCount: 0 };
			const inserted: Doc = { ...filter, ...(update.$setOnInsert ?? {}), ...(update.$set ?? {}) };
			this.docs.push(inserted);
			return { matchedCount: 0, upsertedCount: 1 };
		}
		applyUpdate(doc, update);
		return { matchedCount: 1, modifiedCount: 1 };
	}

	async updateMany(filter: Record<string, unknown>, update: { $set?: Doc }) {
		let modified = 0;
		for (const doc of this.docs) {
			if (!matches(doc, filter)) continue;
			applyUpdate(doc, update);
			modified++;
		}
		return { modifiedCount: modified };
	}

	async findOneAndUpdate(
		filter: Record<string, unknown>,
		update: { $set?: Doc; $inc?: Record<string, number> },
		options?: { returnDocument?: 'before' | 'after' }
	) {
		const doc = this.docs.find((candidate) => matches(candidate, filter));
		if (!doc) return null;
		const before = { ...doc };
		applyUpdate(doc, update);
		return options?.returnDocument === 'before' ? before : doc;
	}

	async countDocuments(filter: Record<string, unknown>) {
		return this.docs.filter((doc) => matches(doc, filter)).length;
	}

	async deleteMany(filter: Record<string, unknown>) {
		const before = this.docs.length;
		this.docs = this.docs.filter((doc) => !matches(doc, filter));
		return { deletedCount: before - this.docs.length };
	}

	async deleteOne(filter: Record<string, unknown>) {
		const index = this.docs.findIndex((doc) => matches(doc, filter));
		if (index < 0) return { deletedCount: 0 };
		this.docs.splice(index, 1);
		return { deletedCount: 1 };
	}
}

export interface MemoryMongo {
	collection(name: string): MemoryCollection;
}

export function createMemoryMongo(): MemoryMongo {
	const collections = new Map<string, MemoryCollection>();
	return {
		collection(name: string) {
			let collection = collections.get(name);
			if (!collection) {
				collection = new MemoryCollection();
				collections.set(name, collection);
			}
			return collection;
		}
	};
}
