import Stripe from 'stripe';
import { env } from '$env/dynamic/private';
import clientPromise from '$lib/db/mongo';
import { processStripeWebhook } from '$lib/server/billing';
import { notifyLifetimeGranted } from '$lib/server/lifecycle/send';
import type { RequestHandler } from './$types';

// Stripe signs the raw body. Read it as text and verify before any grant.
// Dashboard endpoint: https://boardbuddy.cloud/api/stripe/webhook
// Signing secret: STRIPE_WEBHOOK_SECRET
export const POST: RequestHandler = async ({ request }) => {
	const rawBody = await request.text();
	const stripe = new Stripe(env.STRIPE_SECRET_KEY);
	const db = (await clientPromise).db();

	const result = await processStripeWebhook({
		rawBody,
		signature: request.headers.get('stripe-signature'),
		secret: env.STRIPE_WEBHOOK_SECRET,
		stripe,
		users: db.collection('users'),
		loadPrice: () => stripe.prices.retrieve(env.STRIPE_PRICE_ID),
		onLifetimeGranted: (userId) => {
			void notifyLifetimeGranted(userId, { ok: true, already: false }).catch((error) => {
				console.error('paid_welcome failed', error);
			});
		}
	});

	return new Response(result.body, {
		status: result.status,
		headers: result.status === 200 ? { 'Content-Type': 'application/json' } : undefined
	});
};
