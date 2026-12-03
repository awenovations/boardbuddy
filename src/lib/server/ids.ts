import { ObjectId } from 'mongodb';

/**
 * String and ObjectId forms of a user id.
 * API keys store `user_id` as a string. Historic rows may have used an ObjectId.
 */
export function idVariants(userId: unknown): unknown[] {
	if (userId == null || userId === '') return [];

	const asString = String(userId);
	const values: unknown[] = [asString];

	if (typeof userId !== 'string') {
		values.push(userId);
	}

	if (/^[a-fA-F0-9]{24}$/.test(asString)) {
		const alreadyHasObjectId = values.some(
			(value) => typeof value === 'object' && value !== null && String(value) === asString
		);
		if (!alreadyHasObjectId) {
			values.push(new ObjectId(asString));
		}
	}

	return values;
}

export async function findUserById(
	users: { findOne(filter: Record<string, unknown>): Promise<Record<string, unknown> | null> },
	userId: unknown
) {
	const variants = idVariants(userId);
	if (variants.length === 0) return null;
	if (variants.length === 1) return users.findOne({ _id: variants[0] });
	return users.findOne({ $or: variants.map((variant) => ({ _id: variant })) });
}
