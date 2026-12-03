import { fail } from '@sveltejs/kit';
import mongoDbClient from '$lib/db/mongo';
import { maskEmail, verifyUnsub } from '$lib/server/lifecycle/unsubscribe';
import type { Actions, PageServerLoad } from './$types';

/** GET never changes state. Link scanners and prefetch stay safe. */
export const load: PageServerLoad = ({ url }) => {
	const payload = verifyUnsub(url.searchParams.get('token'));
	if (!payload) return { valid: false, masked: '' };
	return { valid: true, masked: maskEmail(payload.e) };
};

export const actions: Actions = {
	default: async ({ url }) => {
		const payload = verifyUnsub(url.searchParams.get('token'));
		if (!payload) return fail(400, { message: 'This unsubscribe link is invalid.' });

		await (
			await mongoDbClient
		)
			.db()
			.collection('email_suppressions')
			.updateOne(
				{ _id: payload.e } as never,
				{
					$setOnInsert: {
						scope: 'lifecycle',
						reason: 'unsubscribed',
						createdAt: new Date(),
						source: 'link'
					}
				},
				{ upsert: true }
			);

		return { done: true as const };
	}
};
