/* eslint-disable @typescript-eslint/no-explicit-any */
import { createHmac } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('$lib/db/mongo', () => ({
	default: Promise.resolve({
		db: () => {
			throw new Error('tests pass a db');
		}
	})
}));
import { grantLifetime } from '$lib/server/billing';
import { EMAILS } from './lifecycle-emails';
import {
	deliverLifecycleEmail,
	dueKey,
	firstNameFrom,
	lifecycleTick,
	readMailgunWebhook,
	renderEmail,
	replyTo,
	signUnsub,
	timeLeftPhrase,
	verifyUnsub
} from './lifecycle';

const H = 3600e3;
const NOW = Date.UTC(2026, 11, 3, 12);
const saved = { ...process.env };

afterEach(() => {
	process.env = { ...saved };
});

function memory() {
	const tables = new Map<string, Record<string, any>[]>();
	const rows = (name: string) => tables.get(name) ?? tables.set(name, []).get(name)!;
	const ok = (doc: any, filter: any) =>
		Object.entries(filter ?? {}).every(([key, expected]) => {
			const value = doc[key];
			if (expected && typeof expected === 'object' && !(expected instanceof Date)) {
				const ops = expected as any;
				if ('$in' in ops) return ops.$in.some((item: any) => `${item}` === `${value}`);
				if ('$nin' in ops) return !ops.$nin.includes(value);
				if ('$ne' in ops) return value !== ops.$ne;
				if ('$exists' in ops) return (value !== undefined) === ops.$exists;
				if ('$regex' in ops) return typeof value === 'string' && new RegExp(ops.$regex).test(value);
				const left = value instanceof Date ? value.getTime() : value;
				const num = (n: any) => (n instanceof Date ? n.getTime() : n);
				if ('$gte' in ops && !(typeof left === 'number' && left >= num(ops.$gte))) return false;
				if ('$lt' in ops && !(typeof left === 'number' && left < num(ops.$lt))) return false;
				return true;
			}
			return value === expected || `${value}` === `${expected}`;
		});
	const col = (name: string) => ({
		async createIndex() {},
		async insertOne(doc: any) {
			const docs = rows(name);
			if (
				doc.userId &&
				docs.some((row) => row.userId === doc.userId && row.emailKey === doc.emailKey)
			) {
				const error: any = new Error('E11000');
				error.code = 11000;
				throw error;
			}
			docs.push({ ...doc });
		},
		async findOne(filter: any) {
			return rows(name).find((doc) => ok(doc, filter)) ?? null;
		},
		find(filter: any) {
			const cursor = {
				limit() {
					return cursor;
				},
				async toArray() {
					return rows(name).filter((doc) => ok(doc, filter));
				}
			};
			return cursor;
		},
		async updateOne(filter: any, update: any, options?: { upsert?: boolean }) {
			const docs = rows(name);
			const doc = docs.find((row) => ok(row, filter));
			if (!doc) {
				if (options?.upsert) docs.push({ ...filter, ...update.$setOnInsert, ...update.$set });
				return;
			}
			Object.assign(doc, update.$set);
			if (update.$inc)
				for (const [key, amount] of Object.entries(update.$inc))
					doc[key] = (doc[key] ?? 0) + amount;
		},
		async updateMany(filter: any, update: any) {
			for (const doc of rows(name)) if (ok(doc, filter)) Object.assign(doc, update.$set);
		},
		async findOneAndUpdate(filter: any, update: any) {
			const doc = rows(name).find((row) => ok(row, filter));
			if (!doc) return null;
			Object.assign(doc, update.$set);
			if (update.$inc)
				for (const [key, amount] of Object.entries(update.$inc))
					doc[key] = (doc[key] ?? 0) + amount;
			return doc;
		},
		async countDocuments(filter: any) {
			return rows(name).filter((doc) => ok(doc, filter)).length;
		}
	});
	return { collection: col, rows };
}

const user = (extra: Record<string, unknown> = {}) => ({
	_id: 'user-1',
	email: 'Ada@Example.com',
	name: 'Ada Lovelace',
	role: 'trial',
	emailVerified: true,
	createdDate: NOW - 2 * H,
	...extra
});

describe('lifecycle', () => {
	it('keeps the windows disjoint and the greeting fallback', () => {
		expect(dueKey(0)).toBe('trial_welcome_d0');
		expect(dueKey(24 * H)).toBeNull();
		expect(dueKey(36 * H)).toBe('trial_diagrams_d2');
		expect(dueKey(60 * H)).toBe('trial_ending_h60');
		expect(dueKey(120 * H)).toBe('winback_d5');
		expect(dueKey(168 * H)).toBeNull();
		expect(firstNameFrom('appleUser-abc')).toBe('there');
		expect(timeLeftPhrase(0, 62 * H)).toBe('about 12 hours');
		expect(timeLeftPhrase(0, 62 * H + 1)).toBe('a few hours');
	});

	it('renders the existing BoardBuddy shell without a raw url or a street address', () => {
		delete process.env.LIFECYCLE_REPLY_TO;
		const vars = {
			firstName: 'Ada',
			appUrl: 'https://boardbuddy.cloud',
			ctaUrl:
				'https://boardbuddy.cloud/app?utm_source=lifecycle&utm_medium=email&utm_campaign=paid_welcome',
			docsUrl:
				'https://boardbuddy.cloud/docs?utm_source=lifecycle&utm_medium=email&utm_campaign=paid_welcome',
			unsubscribeUrl: 'https://boardbuddy.cloud/email/unsubscribe?token=abc',
			timeLeftPhrase: 'about 12 hours',
			hasCards: true,
			hasDiagram: false
		};
		for (const def of Object.values(EMAILS)) {
			const rendered = renderEmail(def, vars);
			expect(rendered.html).toContain('Simplify Your Workflow');
			expect(rendered.html).toContain('#474a50');
			expect(rendered.html.replace(/href="[^"]*"/g, '')).not.toMatch(/https:\/\//);
			expect(rendered.text).not.toMatch(/physical|VERIFY/i);
			expect(rendered.text).toContain('support@boardbuddy.cloud');
			if (def.classification === 'lifecycle') expect(rendered.text).toContain('Unsubscribe');
			else expect(rendered.text).not.toContain('Unsubscribe');
		}
		expect(renderEmail(EMAILS.paid_welcome, vars).html).toContain('>boardbuddy.cloud/docs</a>');
		const ending = renderEmail(EMAILS.trial_ending_h60, vars);
		expect(ending.html.match(/<ul/g)).toHaveLength(1);
		expect(ending.html).toContain("you've made stay saved");
		expect(ending.html.match(/mailto:support@boardbuddy.cloud/g)).toHaveLength(1);
		expect(renderEmail(EMAILS.trial_ending_h60, { ...vars, hasCards: false }).text).not.toContain(
			'stay saved'
		);
		expect(replyTo()).toBe('support@boardbuddy.cloud');
	});

	it('sends once across concurrent calls and skips when dry-run, paid, or unsubscribed', async () => {
		process.env.NODE_ENV = 'test';
		process.env.LIFECYCLE_DRY_RUN = 'false';
		process.env.LIFECYCLE_UNSUB_SECRET = 'test-secret-please-123';
		const store = memory();
		await store.collection('users').insertOne(user());
		let sends = 0;
		const send = vi.fn(async () => {
			sends += 1;
			return { id: '<id>' };
		});
		const results = await Promise.all(
			Array.from({ length: 8 }, () =>
				deliverLifecycleEmail(store, 'user-1', 'trial_welcome_d0', NOW, send)
			)
		);
		expect(sends).toBe(1);
		expect(results.filter((result) => result.status === 'sent')).toHaveLength(1);
		expect(send.mock.calls[0][0].replyTo).toBe('support@boardbuddy.cloud');

		process.env.LIFECYCLE_DRY_RUN = 'true';
		expect(
			(await deliverLifecycleEmail(store, 'user-1', 'trial_diagrams_d2', NOW + 40 * H, send)).status
		).toBe('dry-run');

		process.env.LIFECYCLE_DRY_RUN = 'false';
		await store
			.collection('users')
			.updateOne({ _id: 'user-1' }, { $set: { role: 'lifetime', lifetimeGrantedAt: NOW } });
		expect(
			(await deliverLifecycleEmail(store, 'user-1', 'trial_ending_h60', NOW, send)).reason
		).toBe('paid');
		await store
			.collection('email_suppressions')
			.insertOne({ _id: 'ada@example.com', scope: 'lifecycle' });
		await store
			.collection('users')
			.updateOne({ _id: 'user-1' }, { $set: { role: 'trial', lifetimeGrantedAt: undefined } });
		expect((await deliverLifecycleEmail(store, 'user-1', 'winback_d5', NOW, send)).reason).toBe(
			'unsubscribed'
		);
	});

	it('grants paid welcome once and catches a missed welcome on the next tick', async () => {
		process.env.NODE_ENV = 'test';
		process.env.LIFECYCLE_DRY_RUN = 'false';
		process.env.LIFECYCLE_UNSUB_SECRET = 'test-secret-please-123';
		const store = memory();
		await store.collection('users').insertOne(user({ _id: 'user-a', email: 'a@example.com' }));
		const first = await grantLifetime(
			store.collection('users'),
			'user-a',
			{ source: 'webhook', paymentIntentId: 'pi_1' },
			NOW
		);
		expect(first).toMatchObject({ ok: true, already: false });
		expect(
			(
				await deliverLifecycleEmail(store, 'user-a', 'paid_welcome', NOW, async () => ({
					id: '<p>'
				}))
			).status
		).toBe('sent');
		const second = await grantLifetime(
			store.collection('users'),
			'user-a',
			{ source: 'success-page', paymentIntentId: 'pi_2' },
			NOW
		);
		expect(second).toMatchObject({ already: true });
		expect(
			(
				await deliverLifecycleEmail(store, 'user-a', 'paid_welcome', NOW, async () => ({
					id: '<p>'
				}))
			).status
		).toBe('duplicate');

		await store.collection('users').insertOne(user({ _id: 'early', email: 'e@example.com' }));
		await lifecycleTick(store, NOW, async () => ({ id: '<t>' }));
		expect(
			store
				.rows('lifecycle_emails')
				.some((row) => row.userId === 'early' && row.emailKey === 'trial_welcome_d0')
		).toBe(true);
	});

	it('signs unsubscribe tokens and verifies a Mailgun complaint', () => {
		process.env.NODE_ENV = 'test';
		process.env.LIFECYCLE_UNSUB_SECRET = 'test-secret-please-123';
		const token = signUnsub(' Ada@Example.com ');
		expect(verifyUnsub(token)?.e).toBe('ada@example.com');
		expect(verifyUnsub(token.slice(0, -2))).toBeNull();
		const now = NOW;
		const timestamp = String(Math.floor(now / 1000));
		const signature = createHmac('sha256', 'key')
			.update(timestamp + 'tok')
			.digest('hex');
		expect(
			readMailgunWebhook(
				{
					signature: { timestamp, token: 'tok', signature },
					'event-data': { event: 'complained', recipient: 'A@x.com' }
				},
				'key',
				now
			)
		).toMatchObject({ ok: true, ignored: false, recipient: 'a@x.com', reason: 'complaint' });
	});
});
