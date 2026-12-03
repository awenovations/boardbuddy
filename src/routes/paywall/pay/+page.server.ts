import Stripe from 'stripe';
import { redirect } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import clientPromise from '$lib/db/mongo';
import { lucia, validateUserAndGetDetails } from '$lib/server/auth';
import { getOrCreatePaymentIntent, payPageDecision } from '$lib/server/billing';
import { notifyLifetimeGranted } from '$lib/server/lifecycle/send';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ cookies, url }) => {
	const sessionId = cookies.get(lucia.sessionCookieName);
	const session = sessionId ? await validateUserAndGetDetails(sessionId) : null;
	const user = session?.user ?? null;
	const decision = payPageDecision(user);

	if (decision.action === 'signin' || !user) {
		throw redirect(302, `/signin?redirect=${encodeURIComponent('/paywall/pay')}`);
	}

	if (decision.action === 'app') {
		throw redirect(302, '/app');
	}

	const stripe = new Stripe(env.STRIPE_SECRET_KEY);
	const price = await stripe.prices.retrieve(env.STRIPE_PRICE_ID);
	const db = (await clientPromise).db();
	const result = await getOrCreatePaymentIntent({
		stripe,
		users: db.collection('users'),
		user,
		price
	});

	if (result.alreadyPaid) {
		if (result.freshGrant) {
			void notifyLifetimeGranted(String(user._id), { ok: true, already: false }).catch((error) => {
				console.error('paid_welcome failed', error);
			});
		}
		throw redirect(302, '/app');
	}

	return {
		clientSecret: result.paymentIntent.client_secret,
		userEmail: session?.user.email ?? null,
		paymentError: url.searchParams.get('payment_error')
	};
};
