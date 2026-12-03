import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SendMailInput } from '$lib/server/mailer';
import { dueKey } from './emails';
import { createMemoryMongo, type MemoryMongo } from './memory-mongo';
import { HOUR_MS } from './render';
import { backfillMissingEmailVerified, type LifecycleDb } from './send';
import { lifecycleTick, retryFailed, sweepStalePending } from './scheduler';

vi.mock('$lib/db/mongo', () => ({
	default: Promise.resolve({
		db: () => {
			throw new Error('scheduler tests pass a db in');
		}
	})
}));

const NOW = Date.UTC(2026, 11, 3, 15, 0, 0);
const ENV = [
	'LIFECYCLE_DRY_RUN',
	'LIFECYCLE_UNSUB_SECRET',
	'LIFECYCLE_START_AT',
	'NODE_ENV'
] as const;
const saved = new Map(ENV.map((key) => [key, process.env[key]]));

describe('due windows', () => {
	const H = HOUR_MS;
	it('keeps the five windows disjoint and never sends a missed one', () => {
		expect(dueKey(0)).toBe('trial_welcome_d0');
		expect(dueKey(24 * H - 1)).toBe('trial_welcome_d0');
		expect(dueKey(24 * H)).toBeNull();
		expect(dueKey(30 * H)).toBeNull();
		expect(dueKey(36 * H)).toBe('trial_diagrams_d2');
		expect(dueKey(54 * H - 1)).toBe('trial_diagrams_d2');
		expect(dueKey(54 * H)).toBeNull();
		expect(dueKey(60 * H)).toBe('trial_ending_h60');
		expect(dueKey(70 * H - 1)).toBe('trial_ending_h60');
		expect(dueKey(70 * H)).toBeNull();
		expect(dueKey(75 * H)).toBeNull();
		expect(dueKey(120 * H)).toBe('winback_d5');
		expect(dueKey(168 * H - 1)).toBe('winback_d5');
		expect(dueKey(168 * H)).toBeNull();
	});
});

describe('lifecycleTick', () => {
	let db: MemoryMongo;

	beforeEach(() => {
		db = createMemoryMongo();
		process.env.NODE_ENV = 'test';
		process.env.LIFECYCLE_DRY_RUN = 'false';
		process.env.LIFECYCLE_UNSUB_SECRET = 'test-secret-please-123';
		delete process.env.LIFECYCLE_START_AT;
	});

	afterEach(() => {
		for (const key of ENV) {
			const value = saved.get(key);
			if (value === undefined) delete process.env[key];
			else process.env[key] = value;
		}
	});

	async function addUser(id: string, ageHours: number, extra: Record<string, unknown> = {}) {
		await db.collection('users').insertOne({
			_id: id,
			email: `${id}@example.com`,
			name: 'Ada Lovelace',
			role: 'trial',
			emailVerified: true,
			createdDate: NOW - ageHours * HOUR_MS,
			...extra
		});
	}

	it('sends the one key inside each window and skips the gaps', async () => {
		await addUser('early', 2);
		await addUser('gap', 30);
		await addUser('mid', 40);
		await addUser('ending', 65);
		await addUser('late', 80);
		await addUser('win', 140);
		await addUser('paid', 2, { role: 'lifetime', lifetimeGrantedAt: NOW - HOUR_MS });
		const send = vi.fn(async (input: SendMailInput) => ({ id: `<${input.to}>` }));

		await lifecycleTick(db as unknown as LifecycleDb, NOW, { delayMs: 0, send });
		await lifecycleTick(db as unknown as LifecycleDb, NOW, { delayMs: 0, send });

		const keys = send.mock.calls.map((call) => call[0].vars?.emailKey).sort();
		expect(keys).toEqual([
			'paid_welcome',
			'trial_diagrams_d2',
			'trial_ending_h60',
			'trial_welcome_d0',
			'winback_d5'
		]);
		expect(send).toHaveBeenCalledTimes(5);
		expect(await db.collection('lifecycle_emails').countDocuments({ status: 'sent' })).toBe(5);
	});

	it('lets two overlapping ticks claim each user only once', async () => {
		await addUser('early', 2);
		let sends = 0;
		const send = vi.fn(async () => {
			sends += 1;
			await new Promise((resolve) => setTimeout(resolve, 20));
			return { id: '<id>' };
		});
		await Promise.all([
			lifecycleTick(db as unknown as LifecycleDb, NOW, { delayMs: 0, send }),
			lifecycleTick(db as unknown as LifecycleDb, NOW, { delayMs: 0, send })
		]);
		expect(sends).toBe(1);
	});

	it('retries a failed row once the window is still open, and retires one that closed', async () => {
		await addUser('early', 2);
		await db.collection('lifecycle_emails').insertOne({
			userId: 'early',
			emailKey: 'trial_welcome_d0',
			classification: 'lifecycle',
			to: 'early@example.com',
			status: 'failed',
			attempts: 1,
			failedAt: new Date(NOW - 20 * 60 * 1000),
			claimedAt: new Date(NOW - 20 * 60 * 1000)
		});
		const send = vi.fn(async () => ({ id: '<retry>' }));
		await retryFailed(db as unknown as LifecycleDb, NOW, { send });
		expect(send).toHaveBeenCalledTimes(1);
		expect((await db.collection('lifecycle_emails').findOne({ userId: 'early' }))?.status).toBe(
			'sent'
		);

		await addUser('late', 30);
		await db.collection('lifecycle_emails').insertOne({
			userId: 'late',
			emailKey: 'trial_welcome_d0',
			classification: 'lifecycle',
			status: 'failed',
			attempts: 1,
			failedAt: new Date(NOW - 20 * 60 * 1000)
		});
		await retryFailed(db as unknown as LifecycleDb, NOW, { send });
		const retired = await db.collection('lifecycle_emails').findOne({ userId: 'late' });
		expect(retired?.attempts).toBe(3);
		expect(retired?.lastError).toBe('outside_window');
		expect(send).toHaveBeenCalledTimes(1);
	});

	it('does not retry while dry-run is on, and retires a stale pending claim', async () => {
		await addUser('early', 2);
		await db.collection('lifecycle_emails').insertOne({
			userId: 'early',
			emailKey: 'trial_welcome_d0',
			status: 'failed',
			attempts: 1,
			failedAt: new Date(NOW - 20 * 60 * 1000)
		});
		process.env.LIFECYCLE_DRY_RUN = 'true';
		const send = vi.fn();
		await retryFailed(db as unknown as LifecycleDb, NOW, { send });
		expect(send).not.toHaveBeenCalled();

		process.env.LIFECYCLE_DRY_RUN = 'false';
		await db.collection('lifecycle_emails').insertOne({
			userId: 'pending-user',
			emailKey: 'trial_diagrams_d2',
			status: 'pending',
			attempts: 1,
			claimedAt: new Date(NOW - 11 * 60 * 1000)
		});
		await sweepStalePending(db as unknown as LifecycleDb, NOW);
		const pending = await db.collection('lifecycle_emails').findOne({ userId: 'pending-user' });
		expect(pending).toMatchObject({
			status: 'failed',
			attempts: 3,
			lastError: 'pending expired before send'
		});
	});

	it('backfills missing emailVerified and leaves explicit false alone', async () => {
		await db.collection('users').insertOne({ _id: 'oauth', email: 'o@example.com' });
		await db.collection('users').insertOne({
			_id: 'password',
			email: 'p@example.com',
			emailVerified: false
		});
		await backfillMissingEmailVerified(db as unknown as LifecycleDb);
		expect((await db.collection('users').findOne({ _id: 'oauth' }))?.emailVerified).toBe(true);
		expect((await db.collection('users').findOne({ _id: 'password' }))?.emailVerified).toBe(false);
	});
});
