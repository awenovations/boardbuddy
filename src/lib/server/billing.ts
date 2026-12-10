import type Stripe from 'stripe';
import { isLifetimeOrAdmin } from '$lib/server/entitlements';

export const GENERIC_PAYMENT_ERROR =
	'We could not confirm this payment. Please try again or contact support if you were charged.';

export type LifetimeSource = 'webhook' | 'success-page';

export interface PayableIntent {
	id?: string;
	status?: string | null;
	amount?: number | null;
	currency?: string | null;
	client_secret?: string | null;
	metadata?: { userId?: string | null; email?: string | null } | null;
	last_payment_error?: { message?: string | null } | null;
}

export interface CatalogPrice {
	unit_amount: number | null;
	currency: string;
}

export interface UserBillingStore {
	findOne(filter: { _id: string }): Promise<{ _id: string; role?: string | null } | null>;
	updateOne(
		filter: Record<string, unknown>,
		update: { $set: Record<string, unknown> }
	): Promise<unknown>;
}

export type PaymentVerdict =
	| { ok: true; userId: string }
	| {
			ok: false;
			reason:
				| 'missing-metadata'
				| 'metadata-mismatch'
				| 'not-succeeded'
				| 'amount-mismatch'
				| 'currency-mismatch';
	  };

/**
 * A PaymentIntent grants lifetime only when it succeeded, names a user, and
 * matches the current catalog price. Metadata is checked before status so a
 * mismatched intent never reveals another customer's payment state.
 */
export function evaluatePaymentIntent(
	pi: PayableIntent,
	price: CatalogPrice,
	options?: { expectedUserId?: string }
): PaymentVerdict {
	const userId = pi.metadata?.userId || '';
	if (!userId) return { ok: false, reason: 'missing-metadata' };
	if (options?.expectedUserId !== undefined && userId !== options.expectedUserId) {
		return { ok: false, reason: 'metadata-mismatch' };
	}
	if (pi.status !== 'succeeded') return { ok: false, reason: 'not-succeeded' };
	if (price.unit_amount == null || pi.amount !== price.unit_amount) {
		return { ok: false, reason: 'amount-mismatch' };
	}
	if (pi.currency !== price.currency) return { ok: false, reason: 'currency-mismatch' };
	return { ok: true, userId };
}

export function isReusablePaymentIntent(
	pi: PayableIntent,
	expected: { amount: number; currency: string; userId: string }
) {
	if (pi.status === 'succeeded' || pi.status === 'canceled') return false;
	if (pi.amount !== expected.amount || pi.currency !== expected.currency) return false;
	return pi.metadata?.userId === expected.userId;
}

export function paymentIntentCreateParams(
	user: { _id: unknown; email?: string | null },
	price: { unit_amount: number; currency: string }
) {
	const email = user.email ?? '';
	const params: Stripe.PaymentIntentCreateParams = {
		amount: price.unit_amount,
		currency: price.currency,
		automatic_payment_methods: { enabled: true },
		metadata: {
			userId: String(user._id),
			email
		}
	};

	if (email) params.receipt_email = email;
	return params;
}

export function payPageDecision(user: { role?: string | null } | null) {
	if (!user) return { action: 'signin' as const };
	if (isLifetimeOrAdmin(user.role)) return { action: 'app' as const };
	return { action: 'checkout' as const };
}

export function paymentErrorRedirect(message: string) {
	return `/paywall/pay?payment_error=${encodeURIComponent(message)}`;
}

/** Stripe appends the client secret to the return URL. Keep it out of further redirects. */
export function successReturnPath(url: URL) {
	const params = new URLSearchParams();
	const paymentIntent = url.searchParams.get('payment_intent');
	const redirectStatus = url.searchParams.get('redirect_status');
	if (paymentIntent) params.set('payment_intent', paymentIntent);
	if (redirectStatus) params.set('redirect_status', redirectStatus);
	const query = params.toString();
	return query ? `/paywall/pay/success?${query}` : '/paywall/pay/success';
}

export function successFailureMessage(
	redirectStatus: string | null,
	lastError?: { message?: string | null } | null
) {
	if (redirectStatus === 'canceled') return 'Payment was cancelled.';
	return lastError?.message || 'Payment failed. Please try again.';
}

export function successPageDecision(input: {
	loggedInUserId: string | null;
	paymentIntentId: string | null;
	paymentIntent: PayableIntent | null;
	price: CatalogPrice;
	redirectStatus: string | null;
}):
	| { action: 'missing-intent' }
	| { action: 'signin' }
	| { action: 'grant'; userId: string }
	| { action: 'fail'; message: string } {
	if (!input.paymentIntentId) return { action: 'missing-intent' };
	if (!input.loggedInUserId) return { action: 'signin' };
	if (!input.paymentIntent) return { action: 'fail', message: GENERIC_PAYMENT_ERROR };

	const verdict = evaluatePaymentIntent(input.paymentIntent, input.price, {
		expectedUserId: input.loggedInUserId
	});

	if (verdict.ok) return { action: 'grant', userId: input.loggedInUserId };

	if (verdict.reason === 'not-succeeded') {
		return {
			action: 'fail',
			message: successFailureMessage(input.redirectStatus, input.paymentIntent.last_payment_error)
		};
	}

	return { action: 'fail', message: GENERIC_PAYMENT_ERROR };
}

/**
 * Idempotent. Admin stays admin. A second grant does not overwrite who recorded the first one.
 * Only the metadata user id is updated — callers must already have verified the PaymentIntent.
 */
export async function grantLifetime(
	users: UserBillingStore,
	userId: string,
	details: { paymentIntentId?: string; source: LifetimeSource },
	now = Date.now()
) {
	const existing = await users.findOne({ _id: userId });
	if (!existing) return { ok: false as const, reason: 'missing-user' as const };
	if (existing.role === 'admin' || existing.role === 'lifetime') {
		return { ok: true as const, already: true as const };
	}

	await users.updateOne(
		{ _id: userId, role: { $nin: ['admin', 'lifetime'] } },
		{
			$set: {
				role: 'lifetime',
				...(details.paymentIntentId ? { stripePaymentIntentId: details.paymentIntentId } : {}),
				lifetimeGrantedAt: now,
				lifetimeGrantedVia: details.source
			}
		}
	);

	return { ok: true as const, already: false as const };
}

interface CheckoutSessionLike {
	metadata?: { userId?: string | null } | null;
	payment_status?: string | null;
	amount_total?: number | null;
	currency?: string | null;
	payment_intent?: string | { id?: string } | null;
}

interface StripeEventLike {
	type: string;
	data: { object: PayableIntent & CheckoutSessionLike };
}

export async function handleStripeEvent(input: {
	event: StripeEventLike;
	users: UserBillingStore;
	price: CatalogPrice;
	log?: { error: (message: string) => void; info: (message: string) => void };
	onLifetimeGranted?: (userId: string) => void;
}) {
	const log = input.log ?? console;

	if (input.event.type === 'payment_intent.succeeded') {
		const pi = input.event.data.object;
		const verdict = evaluatePaymentIntent(pi, input.price);
		if (!verdict.ok) {
			log.info(
				`Stripe webhook ignored PaymentIntent ${pi.id ?? '(missing id)'}: ${verdict.reason}`
			);
			return;
		}

		const granted = await grantLifetime(input.users, verdict.userId, {
			paymentIntentId: pi.id,
			source: 'webhook'
		});
		if (!granted.ok) {
			log.info(`Stripe webhook PaymentIntent ${pi.id ?? '(missing id)'} has no matching user`);
			return;
		}
		if (granted.already === false) input.onLifetimeGranted?.(verdict.userId);
		return;
	}

	if (input.event.type === 'checkout.session.completed') {
		const session = input.event.data.object;
		const userId = session.metadata?.userId || '';
		if (!userId) {
			log.info('Stripe checkout.session.completed without userId metadata; ignoring');
			return;
		}
		if (session.payment_status !== 'paid') return;
		if (
			session.amount_total !== input.price.unit_amount ||
			session.currency !== input.price.currency
		) {
			log.error('Stripe checkout session amount did not match the catalog price');
			return;
		}

		const paymentIntentId =
			typeof session.payment_intent === 'string'
				? session.payment_intent
				: session.payment_intent?.id;
		const granted = await grantLifetime(input.users, userId, {
			paymentIntentId,
			source: 'webhook'
		});
		if (granted.ok && granted.already === false) input.onLifetimeGranted?.(userId);
	}
}

export async function processStripeWebhook(input: {
	rawBody: string;
	signature: string | null;
	secret: string | undefined;
	stripe: Stripe;
	users: UserBillingStore;
	loadPrice: () => Promise<CatalogPrice>;
	log?: { error: (message: string) => void; info: (message: string) => void };
	onLifetimeGranted?: (userId: string) => void;
}): Promise<{ status: number; body: string }> {
	const log = input.log ?? console;

	if (!input.secret) {
		log.error('STRIPE_WEBHOOK_SECRET is not configured');
		return { status: 500, body: 'Webhook not configured' };
	}

	if (!input.signature) {
		return { status: 400, body: 'Missing Stripe signature' };
	}

	let event: Stripe.Event;
	try {
		event = input.stripe.webhooks.constructEvent(input.rawBody, input.signature, input.secret);
	} catch {
		log.error('Stripe webhook signature verification failed');
		return { status: 400, body: 'Invalid signature' };
	}

	try {
		const price = await input.loadPrice();
		await handleStripeEvent({
			event: event as unknown as StripeEventLike,
			users: input.users,
			price,
			log,
			onLifetimeGranted: input.onLifetimeGranted
		});
	} catch {
		log.error('Stripe webhook handler failed');
		return { status: 500, body: 'Webhook handler failed' };
	}

	return { status: 200, body: JSON.stringify({ received: true }) };
}

interface StripeClient {
	paymentIntents: {
		retrieve(id: string): Promise<PayableIntent>;
		create(
			params: Stripe.PaymentIntentCreateParams
		): Promise<PayableIntent & { id: string; client_secret?: string | null }>;
	};
}

/**
 * Reuse an open PaymentIntent for this user and price.
 * A succeeded intent that still verifies upgrades the user instead of charging them again.
 */
export async function getOrCreatePaymentIntent(input: {
	stripe: StripeClient;
	users: UserBillingStore & {
		updateOne(
			filter: Record<string, unknown>,
			update: { $set: Record<string, unknown> }
		): Promise<unknown>;
	};
	user: { _id: unknown; email?: string | null; stripePaymentIntentId?: string | null };
	price: CatalogPrice;
	onLifetimeGranted?: (userId: string) => void;
}) {
	const amount = input.price.unit_amount;
	if (amount == null) {
		throw new Error('Stripe price has no unit_amount');
	}
	const price = { unit_amount: amount, currency: input.price.currency };

	const userId = String(input.user._id);
	const storedId = input.user.stripePaymentIntentId;

	if (storedId) {
		try {
			const existing = await input.stripe.paymentIntents.retrieve(storedId);
			const verdict = evaluatePaymentIntent(existing, price, { expectedUserId: userId });
			if (existing.status === 'succeeded' && verdict.ok) {
				const granted = await grantLifetime(input.users, userId, {
					paymentIntentId: existing.id,
					source: 'success-page'
				});
				if (granted.ok && granted.already === false) input.onLifetimeGranted?.(userId);
				return {
					alreadyPaid: true as const,
					freshGrant: granted.ok && granted.already === false,
					paymentIntent: existing
				};
			}

			if (isReusablePaymentIntent(existing, { amount, currency: price.currency, userId })) {
				return { alreadyPaid: false as const, freshGrant: false as const, paymentIntent: existing };
			}
		} catch {
			// The stored id is missing or no longer readable. Create a new intent below.
		}
	}

	const created = await input.stripe.paymentIntents.create(
		paymentIntentCreateParams(input.user, price)
	);
	await input.users.updateOne(
		{ _id: input.user._id },
		{ $set: { stripePaymentIntentId: created.id } }
	);
	return { alreadyPaid: false as const, freshGrant: false as const, paymentIntent: created };
}
