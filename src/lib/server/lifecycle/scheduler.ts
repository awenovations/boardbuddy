import mongoDbClient from '$lib/db/mongo';
import { isLifecycleDryRun, lifecycleEmailsEnabled, lifecycleStartAt } from './config';
import { dueKey } from './emails';
import {
	backfillMissingEmailVerified,
	deliverLifecycleEmail,
	ensureLifecycleIndexes,
	redeliverClaimed,
	type DeliverDeps,
	type LifecycleDb
} from './send';
import { HOUR_MS, type EmailKey } from './render';

export const TICK_MS = 15 * 60 * 1000;
const RETRY_AFTER_MS = 15 * 60 * 1000;
const STALE_PENDING_MS = 10 * 60 * 1000;
const BATCH_LIMIT = 25;
const MAILGUN_GAP_MS = 1100;

let started = false;
let running = false;

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export interface TickOptions extends DeliverDeps {
	delayMs?: number;
	batchLimit?: number;
}

export async function lifecycleTick(db: LifecycleDb, now = Date.now(), options: TickOptions = {}) {
	const delayMs = options.delayMs ?? MAILGUN_GAP_MS;
	const batchLimit = options.batchLimit ?? BATCH_LIMIT;
	const startAt = lifecycleStartAt();
	const since = Math.max(startAt, now - 168 * HOUR_MS);

	const users = await db
		.collection('users')
		.find(
			{
				createdDate: { $gte: since },
				role: { $nin: ['lifetime', 'admin'] },
				emailVerified: { $ne: false }
			},
			{ projection: { _id: 1, createdDate: 1 } }
		)
		.limit(500)
		.toArray();

	const ids = users.map((user) => `${user._id}`);
	const existing = ids.length
		? await db
				.collection('lifecycle_emails')
				.find({ userId: { $in: ids } }, { projection: { userId: 1, emailKey: 1 } })
				.toArray()
		: [];
	const done = new Set(existing.map((row) => `${row.userId}:${row.emailKey}`));

	let sent = 0;
	for (const user of users) {
		const createdDate = user.createdDate;
		if (typeof createdDate !== 'number') continue;
		const key = dueKey(now - createdDate);
		if (!key || done.has(`${user._id}:${key}`)) continue;

		const result = await deliverLifecycleEmail(db, `${user._id}`, key, now, options);
		if (result.status === 'sent' || result.status === 'failed') {
			if (delayMs > 0) await delay(delayMs);
		}
		if (result.status === 'sent' && ++sent >= batchLimit) break;
	}

	await paidCatchUp(db, now, options);
	await retryFailed(db, now, options);
	await sweepStalePending(db, now);
}

async function paidCatchUp(db: LifecycleDb, now: number, options: TickOptions) {
	const since = Math.max(lifecycleStartAt(), now - 48 * HOUR_MS);
	const users = await db
		.collection('users')
		.find({ role: 'lifetime', lifetimeGrantedAt: { $gte: since } }, { projection: { _id: 1 } })
		.limit(100)
		.toArray();
	if (!users.length) return;

	const existing = await db
		.collection('lifecycle_emails')
		.find(
			{ userId: { $in: users.map((user) => `${user._id}`) }, emailKey: 'paid_welcome' },
			{ projection: { userId: 1 } }
		)
		.toArray();
	const done = new Set(existing.map((row) => `${row.userId}`));

	for (const user of users) {
		if (done.has(`${user._id}`)) continue;
		await deliverLifecycleEmail(db, `${user._id}`, 'paid_welcome', now, options);
	}
}

export async function retryFailed(db: LifecycleDb, now = Date.now(), options: TickOptions = {}) {
	if (isLifecycleDryRun()) return;
	const cutoff = new Date(now - RETRY_AFTER_MS);
	const rows = await db
		.collection('lifecycle_emails')
		.find({ status: 'failed', attempts: { $lt: 3 }, failedAt: { $lt: cutoff } })
		.limit(10)
		.toArray();

	for (const row of rows) {
		const claimed = await db.collection('lifecycle_emails').findOneAndUpdate(
			{
				userId: row.userId,
				emailKey: row.emailKey,
				status: 'failed',
				attempts: { $lt: 3 }
			},
			{ $set: { status: 'pending', claimedAt: new Date(now) }, $inc: { attempts: 1 } },
			{ returnDocument: 'after' }
		);
		if (!claimed) continue;
		await redeliverClaimed(db, `${row.userId}`, row.emailKey as EmailKey, now, options);
	}
}

/** A pending row older than 10 minutes is retired. Missed beats a second send. */
export async function sweepStalePending(db: LifecycleDb, now = Date.now()) {
	const cutoff = new Date(now - STALE_PENDING_MS);
	await db.collection('lifecycle_emails').updateMany(
		{ status: 'pending', claimedAt: { $lt: cutoff } },
		{
			$set: {
				status: 'failed',
				failedAt: new Date(now),
				attempts: 3,
				lastError: 'pending expired before send'
			}
		}
	);
}

export function startLifecycleScheduler() {
	if (started || !lifecycleEmailsEnabled()) return;
	started = true;

	const run = async () => {
		if (running) return;
		running = true;
		try {
			const db = (await mongoDbClient).db() as unknown as LifecycleDb;
			await ensureLifecycleIndexes(db);
			await backfillMissingEmailVerified(db);
			await lifecycleTick(db);
		} catch (error) {
			console.error('lifecycle tick failed', error);
		} finally {
			running = false;
		}
	};

	void run();
	setInterval(run, TICK_MS).unref();
}

export function resetLifecycleSchedulerForTests() {
	started = false;
	running = false;
}
