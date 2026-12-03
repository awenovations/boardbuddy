import Stripe from 'stripe';
import { redirect } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import clientPromise from '$lib/db/mongo';
import { lucia, validateUserAndGetDetails } from '$lib/server/auth';
import {
	GENERIC_PAYMENT_ERROR,
	grantLifetime,
	paymentErrorRedirect,
	successPageDecision,
	successReturnPath
} from '$lib/server/billing';
import { notifyLifetimeGranted } from '$lib/server/lifecycle/send';
import { safeInternalRedirect } from '$lib/server/redirects';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ cookies, url }) => {
	const paymentIntentId = url.searchParams.get('payment_intent');
	const redirectStatus = url.searchParams.get('redirect_status');

	const sessionId = cookies.get(lucia.sessionCookieName);
	const session = sessionId ? await validateUserAndGetDetails(sessionId) : null;

	if (!paymentIntentId) {
		throw redirect(302, '/paywall/pay');
	}

	if (!session?.user) {
		throw redirect(
			302,
			`/signin?redirect=${encodeURIComponent(safeInternalRedirect(successReturnPath(url), '/paywall/pay'))}`
		);
	}

	const stripe = new Stripe(env.STRIPE_SECRET_KEY);
	const price = await stripe.prices.retrieve(env.STRIPE_PRICE_ID);

	let paymentIntent = null;
	try {
		paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
	} catch {
		console.error('PaymentIntent retrieve failed');
		throw redirect(302, paymentErrorRedirect(GENERIC_PAYMENT_ERROR));
	}

	const decision = successPageDecision({
		loggedInUserId: String(session.user._id),
		paymentIntentId,
		paymentIntent,
		price,
		redirectStatus
	});

	if (decision.action === 'missing-intent') {
		throw redirect(302, '/paywall/pay');
	}

	if (decision.action === 'signin') {
		throw redirect(302, `/signin?redirect=${encodeURIComponent(successReturnPath(url))}`);
	}

	if (decision.action === 'fail') {
		throw redirect(302, paymentErrorRedirect(decision.message));
	}

	const db = (await clientPromise).db();
	const granted = await grantLifetime(db.collection('users'), decision.userId, {
		paymentIntentId,
		source: 'success-page'
	});
	if (granted.ok && granted.already === false) {
		void notifyLifetimeGranted(decision.userId, granted).catch((error) => {
			console.error('paid_welcome failed', error);
		});
	}
};
