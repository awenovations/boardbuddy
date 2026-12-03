import Stripe from 'stripe';
import { describe, expect, it, vi } from 'vitest';
import {
	GENERIC_PAYMENT_ERROR,
	evaluatePaymentIntent,
	getOrCreatePaymentIntent,
	grantLifetime,
	isReusablePaymentIntent,
	payPageDecision,
	paymentIntentCreateParams,
	processStripeWebhook,
	successPageDecision,
	successReturnPath
} from './billing';

const PRICE = { unit_amount: 3000, currency: 'usd' };
const SECRET = 'whsec_test_secret';
const stripe = new Stripe('sk_test_placeholder');

function memoryUsers(seed: Array<Record<string, unknown> & { _id: string; role?: string | null }>) {
	const rows = seed.map((row) => ({ ...row }));
	return {
		rows,
		async findOne(filter: { _id: string }) {
			return rows.find((row) => row._id === filter._id) ?? null;
		},
		async updateOne(
			filter: { _id?: unknown; role?: { $nin?: string[] } },
			update: { $set: Record<string, unknown> }
		) {
			const row = rows.find((candidate) => candidate._id === filter._id);
			if (!row) return { matchedCount: 0 };
			if (filter.role?.$nin?.includes(row.role ?? '')) return { matchedCount: 0 };
			Object.assign(row, update.$set);
			return { matchedCount: 1 };
		}
	};
}

function succeededIntent(overrides: Record<string, unknown> = {}) {
	return {
		id: 'pi_123',
		status: 'succeeded',
		amount: 3000,
		currency: 'usd',
		metadata: { userId: 'user-a', email: 'a@example.com' },
		...overrides
	};
}

const silent = { error: vi.fn(), info: vi.fn() };

function signedEvent(event: Record<string, unknown>) {
	const rawBody = JSON.stringify(event);
	const signature = stripe.webhooks.generateTestHeaderString({ payload: rawBody, secret: SECRET });
	return { rawBody, signature };
}

describe('evaluatePaymentIntent', () => {
	it('accepts a succeeded intent for the expected user at the catalog price', () => {
		expect(evaluatePaymentIntent(succeededIntent(), PRICE, { expectedUserId: 'user-a' })).toEqual({
			ok: true,
			userId: 'user-a'
		});
	});

	it('rejects a replay onto a different logged-in user before looking at status', () => {
		const verdict = evaluatePaymentIntent(
			succeededIntent({ status: 'requires_payment_method' }),
			PRICE,
			{ expectedUserId: 'user-b' }
		);
		expect(verdict).toEqual({ ok: false, reason: 'metadata-mismatch' });
	});

	it('rejects a missing user, a wrong amount, a wrong currency, and a payment that did not succeed', () => {
		const missing = evaluatePaymentIntent(succeededIntent({ metadata: {} }), PRICE);
		const amount = evaluatePaymentIntent(succeededIntent({ amount: 100 }), PRICE);
		const currency = evaluatePaymentIntent(succeededIntent({ currency: 'eur' }), PRICE);
		const status = evaluatePaymentIntent(succeededIntent({ status: 'processing' }), PRICE);
		expect(missing.ok).toBe(false);
		expect(amount.ok).toBe(false);
		expect(currency.ok).toBe(false);
		expect(status.ok).toBe(false);
		if (!missing.ok) expect(missing.reason).toBe('missing-metadata');
		if (!amount.ok) expect(amount.reason).toBe('amount-mismatch');
		if (!currency.ok) expect(currency.reason).toBe('currency-mismatch');
		if (!status.ok) expect(status.reason).toBe('not-succeeded');
	});
});

describe('successPageDecision', () => {
	it('does not grant lifetime when the PaymentIntent belongs to someone else', () => {
		const decision = successPageDecision({
			loggedInUserId: 'user-b',
			paymentIntentId: 'pi_123',
			paymentIntent: succeededIntent({
				last_payment_error: { message: 'card declined for user a' }
			}),
			price: PRICE,
			redirectStatus: 'succeeded'
		});
		expect(decision).toEqual({ action: 'fail', message: GENERIC_PAYMENT_ERROR });
		expect(JSON.stringify(decision)).not.toContain('card declined');
	});

	it('grants the rightful user and stays quiet when they are already entitled', () => {
		expect(
			successPageDecision({
				loggedInUserId: 'user-a',
				paymentIntentId: 'pi_123',
				paymentIntent: succeededIntent(),
				price: PRICE,
				redirectStatus: 'succeeded'
			})
		).toEqual({ action: 'grant', userId: 'user-a' });
	});

	it('can describe the caller’s own failed payment', () => {
		const decision = successPageDecision({
			loggedInUserId: 'user-a',
			paymentIntentId: 'pi_123',
			paymentIntent: succeededIntent({ status: 'canceled' }),
			price: PRICE,
			redirectStatus: 'canceled'
		});
		expect(decision).toEqual({ action: 'fail', message: 'Payment was cancelled.' });
	});

	it('sends an anonymous visitor to sign in and ignores a missing intent', () => {
		expect(
			successPageDecision({
				loggedInUserId: null,
				paymentIntentId: 'pi_123',
				paymentIntent: succeededIntent(),
				price: PRICE,
				redirectStatus: null
			}).action
		).toBe('signin');
		expect(
			successPageDecision({
				loggedInUserId: 'user-a',
				paymentIntentId: null,
				paymentIntent: null,
				price: PRICE,
				redirectStatus: null
			}).action
		).toBe('missing-intent');
	});
});

describe('payment intent creation', () => {
	it('attaches the user id, email, and receipt email', () => {
		expect(paymentIntentCreateParams({ _id: 'user-a', email: 'a@example.com' }, PRICE)).toEqual({
			amount: 3000,
			currency: 'usd',
			automatic_payment_methods: { enabled: true },
			metadata: { userId: 'user-a', email: 'a@example.com' },
			receipt_email: 'a@example.com'
		});
	});

	it('omits receipt_email when the account has no email', () => {
		const params = paymentIntentCreateParams({ _id: 'user-a', email: '' }, PRICE);
		expect(params.receipt_email).toBeUndefined();
		expect(params.metadata).toEqual({ userId: 'user-a', email: '' });
	});

	it('reuses an open intent and does not reuse a succeeded or canceled one', () => {
		const expected = { amount: 3000, currency: 'usd', userId: 'user-a' };
		expect(
			isReusablePaymentIntent(succeededIntent({ status: 'requires_payment_method' }), expected)
		).toBe(true);
		expect(isReusablePaymentIntent(succeededIntent(), expected)).toBe(false);
		expect(isReusablePaymentIntent(succeededIntent({ status: 'canceled' }), expected)).toBe(false);
		expect(
			isReusablePaymentIntent(
				succeededIntent({ status: 'requires_payment_method', metadata: { userId: 'user-b' } }),
				expected
			)
		).toBe(false);
	});

	it('upgrades from a stored succeeded intent instead of creating another charge', async () => {
		const users = memoryUsers([{ _id: 'user-a', role: 'trial', stripePaymentIntentId: 'pi_123' }]);
		const create = vi.fn();
		const result = await getOrCreatePaymentIntent({
			stripe: { paymentIntents: { retrieve: async () => succeededIntent(), create } },
			users,
			user: { _id: 'user-a', email: 'a@example.com', stripePaymentIntentId: 'pi_123' },
			price: PRICE
		});
		expect(result.alreadyPaid).toBe(true);
		expect(create).not.toHaveBeenCalled();
		expect(users.rows[0].role).toBe('lifetime');
		expect(users.rows[0].lifetimeGrantedVia).toBe('success-page');
	});

	it('creates one intent and stores its id when nothing reusable exists', async () => {
		const users = memoryUsers([{ _id: 'user-a', role: 'trial' }]);
		const created = succeededIntent({ id: 'pi_new', status: 'requires_payment_method' });
		const result = await getOrCreatePaymentIntent({
			stripe: {
				paymentIntents: {
					retrieve: async () => {
						throw new Error('missing');
					},
					create: async () => created
				}
			},
			users,
			user: { _id: 'user-a', email: 'a@example.com', stripePaymentIntentId: 'pi_gone' },
			price: PRICE
		});
		expect(result.alreadyPaid).toBe(false);
		expect(result.paymentIntent.id).toBe('pi_new');
		expect(users.rows[0].stripePaymentIntentId).toBe('pi_new');
	});
});

describe('grantLifetime', () => {
	it('is idempotent and does not overwrite admin', async () => {
		const users = memoryUsers([
			{ _id: 'user-a', role: 'trial' },
			{ _id: 'admin-1', role: 'admin' }
		]);
		await grantLifetime(users, 'user-a', { paymentIntentId: 'pi_123', source: 'webhook' }, 10);
		await grantLifetime(users, 'user-a', { paymentIntentId: 'pi_456', source: 'success-page' }, 99);
		expect(users.rows[0]).toMatchObject({
			role: 'lifetime',
			stripePaymentIntentId: 'pi_123',
			lifetimeGrantedAt: 10,
			lifetimeGrantedVia: 'webhook'
		});

		const admin = await grantLifetime(users, 'admin-1', {
			paymentIntentId: 'pi_123',
			source: 'webhook'
		});
		expect(admin).toEqual({ ok: true, already: true });
		expect(users.rows[1].role).toBe('admin');
		expect(await grantLifetime(users, 'missing', { source: 'webhook' })).toEqual({
			ok: false,
			reason: 'missing-user'
		});
	});
});

describe('processStripeWebhook', () => {
	it('rejects a bad signature with 400 and does not read the price or upgrade anyone', async () => {
		const users = memoryUsers([{ _id: 'user-a', role: 'trial' }]);
		const loadPrice = vi.fn(async () => PRICE);
		const result = await processStripeWebhook({
			rawBody: '{"type":"payment_intent.succeeded"}',
			signature: 't=1,v1=deadbeef',
			secret: SECRET,
			stripe,
			users,
			loadPrice,
			log: silent
		});
		expect(result.status).toBe(400);
		expect(loadPrice).not.toHaveBeenCalled();
		expect(users.rows[0].role).toBe('trial');
	});

	it('tells the caller once when a payment first grants lifetime', async () => {
		const users = memoryUsers([{ _id: 'user-a', role: 'trial' }]);
		const onLifetimeGranted = vi.fn();
		const signed = signedEvent({
			id: 'evt_grant',
			object: 'event',
			type: 'payment_intent.succeeded',
			data: { object: succeededIntent() }
		});
		await processStripeWebhook({
			...signed,
			secret: SECRET,
			stripe,
			users,
			loadPrice: async () => PRICE,
			log: silent,
			onLifetimeGranted
		});
		await processStripeWebhook({
			...signed,
			secret: SECRET,
			stripe,
			users,
			loadPrice: async () => PRICE,
			log: silent,
			onLifetimeGranted
		});
		expect(onLifetimeGranted).toHaveBeenCalledTimes(1);
		expect(onLifetimeGranted).toHaveBeenCalledWith('user-a');
	});

	it('grants lifetime only to the metadata user', async () => {
		const users = memoryUsers([
			{ _id: 'user-a', role: 'trial' },
			{ _id: 'user-b', role: 'trial' }
		]);
		const signed = signedEvent({
			id: 'evt_1',
			object: 'event',
			type: 'payment_intent.succeeded',
			data: { object: succeededIntent() }
		});
		const first = await processStripeWebhook({
			...signed,
			secret: SECRET,
			stripe,
			users,
			loadPrice: async () => PRICE,
			log: silent
		});
		const second = await processStripeWebhook({
			...signed,
			secret: SECRET,
			stripe,
			users,
			loadPrice: async () => PRICE,
			log: silent
		});
		expect(first.status).toBe(200);
		expect(second.status).toBe(200);
		expect(users.rows[0].role).toBe('lifetime');
		expect(users.rows[1].role).toBe('trial');
	});

	it('does not attach an intent that has no metadata or the wrong amount', async () => {
		const users = memoryUsers([{ _id: 'user-a', role: 'trial' }]);
		for (const object of [succeededIntent({ metadata: {} }), succeededIntent({ amount: 50 })]) {
			const signed = signedEvent({
				id: 'evt_ignored',
				object: 'event',
				type: 'payment_intent.succeeded',
				data: { object }
			});
			const result = await processStripeWebhook({
				...signed,
				secret: SECRET,
				stripe,
				users,
				loadPrice: async () => PRICE,
				log: silent
			});
			expect(result.status).toBe(200);
		}
		expect(users.rows[0].role).toBe('trial');
	});

	it('can fulfill checkout.session.completed when that event carries a user id', async () => {
		const users = memoryUsers([{ _id: 'user-a', role: 'trial' }]);
		const signed = signedEvent({
			id: 'evt_cs',
			object: 'event',
			type: 'checkout.session.completed',
			data: {
				object: {
					id: 'cs_123',
					payment_status: 'paid',
					amount_total: 3000,
					currency: 'usd',
					metadata: { userId: 'user-a' },
					payment_intent: 'pi_from_checkout'
				}
			}
		});
		const result = await processStripeWebhook({
			...signed,
			secret: SECRET,
			stripe,
			users,
			loadPrice: async () => PRICE,
			log: silent
		});
		expect(result.status).toBe(200);
		expect(users.rows[0]).toMatchObject({
			role: 'lifetime',
			stripePaymentIntentId: 'pi_from_checkout',
			lifetimeGrantedVia: 'webhook'
		});
	});

	it('returns 500 when the signing secret is not configured', async () => {
		const result = await processStripeWebhook({
			rawBody: '{}',
			signature: 't=1,v1=abc',
			secret: undefined,
			stripe,
			users: memoryUsers([]),
			loadPrice: async () => PRICE,
			log: silent
		});
		expect(result.status).toBe(500);
	});
});

describe('paywall navigation', () => {
	it('sends anonymous visitors to sign in and entitled users to the app', () => {
		expect(payPageDecision(null).action).toBe('signin');
		expect(payPageDecision({ role: 'lifetime' }).action).toBe('app');
		expect(payPageDecision({ role: 'admin' }).action).toBe('app');
		expect(payPageDecision({ role: 'trial' }).action).toBe('checkout');
	});

	it('drops the PaymentIntent client secret from the sign-in return path', () => {
		const url = new URL(
			'https://boardbuddy.cloud/paywall/pay/success?payment_intent=pi_123&payment_intent_client_secret=secret&redirect_status=succeeded'
		);
		expect(successReturnPath(url)).toBe(
			'/paywall/pay/success?payment_intent=pi_123&redirect_status=succeeded'
		);
	});
});
