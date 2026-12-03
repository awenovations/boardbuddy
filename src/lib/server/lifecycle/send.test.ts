import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { grantLifetime, type UserBillingStore } from '$lib/server/billing';
import type { SendMailInput } from '$lib/server/mailer';
import { createMemoryMongo, type MemoryMongo } from './memory-mongo';
import { HOUR_MS } from './render';
import {
	deliverLifecycleEmail,
	sendLifecycleEmail,
	shouldSendPaidWelcome,
	type LifecycleDb,
	type SendResult
} from './send';

function skipReason(result: SendResult) {
	if (result.status !== 'skipped') throw new Error(`expected skipped, received ${result.status}`);
	return result.reason;
}

function mailPayload(send: { mock: { calls: unknown[][] } }) {
	const input = send.mock.calls[0]?.[0] as SendMailInput | undefined;
	if (!input) throw new Error('expected a send');
	return input;
}

const state = vi.hoisted(() => ({ db: null as MemoryMongo | null }));

vi.mock('$lib/db/mongo', () => ({
	default: Promise.resolve({
		db: () => state.db
	})
}));

const NOW = Date.UTC(2026, 11, 3, 12, 0, 0);
const ENV = [
	'LIFECYCLE_DRY_RUN',
	'LIFECYCLE_UNSUB_SECRET',
	'LIFECYCLE_ALLOWLIST',
	'LIFECYCLE_START_AT',
	'LIFECYCLE_DAILY_CAP',
	'LIFECYCLE_DIAGRAM_SMART_RULE',
	'NODE_ENV'
] as const;
const saved = new Map(ENV.map((key) => [key, process.env[key]]));

function restoreEnv() {
	for (const key of ENV) {
		const value = saved.get(key);
		if (value === undefined) delete process.env[key];
		else process.env[key] = value;
	}
}

async function seedUser(db: MemoryMongo, overrides: Record<string, unknown> = {}) {
	await db.collection('users').insertOne({
		_id: 'user-1',
		email: 'Ada@Example.com',
		name: 'Ada Lovelace',
		role: 'trial',
		emailVerified: true,
		createdDate: NOW - 2 * HOUR_MS,
		...overrides
	});
}

describe('deliverLifecycleEmail', () => {
	let db: MemoryMongo;

	beforeEach(() => {
		db = createMemoryMongo();
		state.db = db;
		process.env.NODE_ENV = 'test';
		process.env.LIFECYCLE_DRY_RUN = 'false';
		process.env.LIFECYCLE_UNSUB_SECRET = 'test-secret-please-123';
		delete process.env.LIFECYCLE_ALLOWLIST;
		delete process.env.LIFECYCLE_START_AT;
		delete process.env.LIFECYCLE_DAILY_CAP;
		delete process.env.LIFECYCLE_DIAGRAM_SMART_RULE;
	});

	afterEach(() => {
		restoreEnv();
	});

	it('sends once across ten concurrent calls', async () => {
		await seedUser(db);
		let sends = 0;
		const send = vi.fn(async () => {
			sends += 1;
			await new Promise((resolve) => setTimeout(resolve, 15));
			return { id: '<one@m.boardbuddy.cloud>' };
		});

		const results = await Promise.all(
			Array.from({ length: 10 }, () =>
				sendLifecycleEmail('user-1', 'trial_welcome_d0', NOW, { send })
			)
		);

		expect(sends).toBe(1);
		expect(results.filter((result) => result.status === 'sent')).toHaveLength(1);
		expect(results.filter((result) => result.status === 'duplicate')).toHaveLength(9);
		const row = await db.collection('lifecycle_emails').findOne({ userId: 'user-1' });
		expect(row).toMatchObject({
			status: 'sent',
			emailKey: 'trial_welcome_d0',
			mailgunId: '<one@m.boardbuddy.cloud>'
		});
		const payload = mailPayload(send);
		expect(payload.headers?.['List-Unsubscribe']).toContain('/email/unsubscribe?token=');
		expect(payload.headers?.['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click');
		expect(payload.from).toContain('Benjamin from BoardBuddy');
		expect(payload.replyTo).toBe('support@boardbuddy.cloud');
		expect(payload.text).toContain('Hi Ada,');
		expect(payload.text).toContain('utm_campaign=trial_welcome_d0');
	});

	it('dry-run writes no row and does not call the mailer', async () => {
		await seedUser(db);
		process.env.LIFECYCLE_DRY_RUN = 'true';
		const send = vi.fn();
		const result = await deliverLifecycleEmail(
			db as unknown as LifecycleDb,
			'user-1',
			'trial_welcome_d0',
			NOW,
			{
				send
			}
		);
		expect(result).toEqual({ status: 'dry-run' });
		expect(send).not.toHaveBeenCalled();
		expect(await db.collection('lifecycle_emails').countDocuments({})).toBe(0);

		delete process.env.LIFECYCLE_DRY_RUN;
		const again = await deliverLifecycleEmail(
			db as unknown as LifecycleDb,
			'user-1',
			'trial_welcome_d0',
			NOW,
			{
				send
			}
		);
		expect(again.status).toBe('dry-run');
		expect(await db.collection('lifecycle_emails').countDocuments({})).toBe(0);
	});

	it('records a failure and does not throw when Mailgun fails', async () => {
		await seedUser(db);
		const result = await deliverLifecycleEmail(
			db as unknown as LifecycleDb,
			'user-1',
			'trial_welcome_d0',
			NOW,
			{
				send: async () => {
					throw new Error('mailbox unavailable');
				}
			}
		);
		expect(result).toEqual({ status: 'failed' });
		const row = await db.collection('lifecycle_emails').findOne({ userId: 'user-1' });
		expect(row?.status).toBe('failed');
		expect(row?.lastError).toContain('mailbox unavailable');
	});

	it('suppresses unverified, paid, unsubscribed, allow-listed, and early accounts', async () => {
		await seedUser(db, { emailVerified: false });
		expect(
			skipReason(
				await deliverLifecycleEmail(db as unknown as LifecycleDb, 'user-1', 'trial_welcome_d0', NOW)
			)
		).toBe('unverified');

		await db
			.collection('users')
			.updateOne(
				{ _id: 'user-1' },
				{ $set: { emailVerified: true, role: 'lifetime', lifetimeGrantedAt: NOW } }
			);
		expect(
			skipReason(
				await deliverLifecycleEmail(db as unknown as LifecycleDb, 'user-1', 'trial_welcome_d0', NOW)
			)
		).toBe('paid');

		await db
			.collection('users')
			.updateOne({ _id: 'user-1' }, { $set: { role: 'trial', lifetimeGrantedAt: undefined } });
		await db.collection('email_suppressions').insertOne({
			_id: 'ada@example.com',
			scope: 'lifecycle',
			reason: 'unsubscribed'
		});
		expect(
			skipReason(
				await deliverLifecycleEmail(db as unknown as LifecycleDb, 'user-1', 'trial_welcome_d0', NOW)
			)
		).toBe('unsubscribed');

		await db.collection('email_suppressions').deleteMany({});
		process.env.LIFECYCLE_ALLOWLIST = 'other@example.com';
		expect(
			skipReason(
				await deliverLifecycleEmail(db as unknown as LifecycleDb, 'user-1', 'trial_welcome_d0', NOW)
			)
		).toBe('not_allowlisted');

		delete process.env.LIFECYCLE_ALLOWLIST;
		process.env.LIFECYCLE_START_AT = String(NOW);
		expect(
			skipReason(
				await deliverLifecycleEmail(db as unknown as LifecycleDb, 'user-1', 'trial_welcome_d0', NOW)
			)
		).toBe('before_rollout');
		expect(await db.collection('lifecycle_emails').countDocuments({})).toBe(0);
	});

	it('still sends paid welcome after a lifecycle unsubscribe, and blocks it after a complaint', async () => {
		await seedUser(db, {
			role: 'lifetime',
			lifetimeGrantedAt: NOW - HOUR_MS,
			createdDate: NOW - 10 * HOUR_MS
		});
		await db.collection('email_suppressions').insertOne({
			_id: 'ada@example.com',
			scope: 'lifecycle',
			reason: 'unsubscribed'
		});
		const send = vi.fn(async () => ({ id: '<paid>' }));
		const sent = await deliverLifecycleEmail(
			db as unknown as LifecycleDb,
			'user-1',
			'paid_welcome',
			NOW,
			{ send }
		);
		expect(sent.status).toBe('sent');
		const paid = mailPayload(send);
		expect(paid.headers).toBeUndefined();
		expect(paid.text).not.toContain('Unsubscribe');

		await db.collection('lifecycle_emails').deleteMany({});
		await db
			.collection('email_suppressions')
			.updateOne({ _id: 'ada@example.com' }, { $set: { scope: 'all', reason: 'complaint' } });
		const blocked = await deliverLifecycleEmail(
			db as unknown as LifecycleDb,
			'user-1',
			'paid_welcome',
			NOW,
			{
				send
			}
		);
		expect(blocked).toEqual({ status: 'skipped', reason: 'bounced_or_complaint' });
	});

	it('skips a missed window and stops at the daily cap', async () => {
		await seedUser(db, { createdDate: NOW - 30 * HOUR_MS });
		expect(
			skipReason(
				await deliverLifecycleEmail(db as unknown as LifecycleDb, 'user-1', 'trial_welcome_d0', NOW)
			)
		).toBe('outside_window');

		process.env.LIFECYCLE_DAILY_CAP = '1';
		await db
			.collection('users')
			.updateOne({ _id: 'user-1' }, { $set: { createdDate: NOW - 40 * HOUR_MS } });
		await db.collection('lifecycle_emails').insertOne({
			userId: 'someone-else',
			emailKey: 'trial_welcome_d0',
			classification: 'lifecycle',
			status: 'sent',
			sentAt: new Date(NOW)
		});
		expect(
			skipReason(
				await deliverLifecycleEmail(
					db as unknown as LifecycleDb,
					'user-1',
					'trial_diagrams_d2',
					NOW
				)
			)
		).toBe('daily_cap');
	});

	it('uses the diagram smart rule only when it is turned on', async () => {
		await seedUser(db, { createdDate: NOW - 40 * HOUR_MS });
		await db.collection('tasks').insertOne({
			user_id: 'user-1',
			description: '<img data-drawio="abc">'
		});
		const open = await deliverLifecycleEmail(
			db as unknown as LifecycleDb,
			'user-1',
			'trial_diagrams_d2',
			NOW,
			{
				send: async () => ({ id: '<d>' })
			}
		);
		expect(open.status).toBe('sent');

		await db.collection('lifecycle_emails').deleteMany({});
		process.env.LIFECYCLE_DIAGRAM_SMART_RULE = '1';
		expect(
			skipReason(
				await deliverLifecycleEmail(
					db as unknown as LifecycleDb,
					'user-1',
					'trial_diagrams_d2',
					NOW
				)
			)
		).toBe('condition_false');
	});

	it('includes the saved-boards line when the person has a card', async () => {
		await seedUser(db, { createdDate: NOW - 62 * HOUR_MS });
		await db.collection('tasks').insertOne({ user_id: 'user-1', description: 'a card' });
		const send = vi.fn(async () => ({ id: '<e>' }));
		await deliverLifecycleEmail(db as unknown as LifecycleDb, 'user-1', 'trial_ending_h60', NOW, {
			send
		});
		const ending = mailPayload(send);
		expect(ending.subject).toBe('Your BoardBuddy trial ends in about 12 hours');
		expect(ending.text).toContain("you've made stay saved");
		expect(ending.text).toContain('$30');
	});

	it('sends paid welcome once when lifetime is granted, and not on the second grant', async () => {
		await seedUser(db, { _id: 'user-a', email: 'a@example.com', name: 'Ada Lovelace' });
		const users = db.collection('users');
		const billingUsers = users as unknown as UserBillingStore;
		const send = vi.fn(async () => ({ id: '<paid>' }));
		const first = await grantLifetime(
			billingUsers,
			'user-a',
			{ source: 'webhook', paymentIntentId: 'pi_1' },
			NOW
		);
		expect(shouldSendPaidWelcome(first)).toBe(true);
		expect(
			(
				await deliverLifecycleEmail(db as unknown as LifecycleDb, 'user-a', 'paid_welcome', NOW, {
					send
				})
			).status
		).toBe('sent');

		const second = await grantLifetime(
			billingUsers,
			'user-a',
			{ source: 'success-page', paymentIntentId: 'pi_2' },
			NOW + 5
		);
		expect(shouldSendPaidWelcome(second)).toBe(false);
		expect(
			(
				await deliverLifecycleEmail(
					db as unknown as LifecycleDb,
					'user-a',
					'paid_welcome',
					NOW + 5,
					{ send }
				)
			).status
		).toBe('duplicate');
		expect(send).toHaveBeenCalledTimes(1);
		expect((await users.findOne({ _id: 'user-a' }))?.stripePaymentIntentId).toBe('pi_1');
	});

	it('greets an Apple name as there', async () => {
		await seedUser(db, { name: 'appleUser-6f0c9c4e' });
		const send = vi.fn(async () => ({ id: '<hi>' }));
		await deliverLifecycleEmail(db as unknown as LifecycleDb, 'user-1', 'trial_welcome_d0', NOW, {
			send
		});
		expect(mailPayload(send).text.startsWith('Hi there,')).toBe(true);
	});
});
