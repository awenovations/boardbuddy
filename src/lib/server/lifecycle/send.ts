import mongoDbClient from '$lib/db/mongo';
import { isLifetimeOrAdmin } from '$lib/server/entitlements';
import { sendMail, type SendMailInput } from '$lib/server/mailer';
import {
	appBaseUrl,
	isLifecycleDryRun,
	lifecycleAllowlist,
	lifecycleDailyCap,
	lifecycleFrom,
	lifecyclePhysicalAddress,
	lifecycleReplyTo,
	lifecycleStartAt
} from './config';
import { EMAILS } from './emails';
import {
	HOUR_MS,
	firstNameFrom,
	renderEmail,
	timeLeftPhrase,
	withUtm,
	type EmailDef,
	type EmailKey,
	type Vars
} from './render';
import { signUnsub } from './unsubscribe';

export type SkipReason =
	| 'user_deleted'
	| 'no_email'
	| 'unverified'
	| 'bounced_or_complaint'
	| 'unsubscribed'
	| 'paid'
	| 'not_paid'
	| 'outside_window'
	| 'before_rollout'
	| 'condition_false'
	| 'not_allowlisted'
	| 'daily_cap'
	| 'not_a_new_grant';

export type SendResult =
	| { status: 'skipped'; reason: SkipReason }
	| { status: 'dry-run' }
	| { status: 'duplicate' }
	| { status: 'sent' }
	| { status: 'failed' };

interface UserDoc {
	_id: unknown;
	email?: string;
	name?: string;
	role?: string | null;
	emailVerified?: boolean;
	createdDate?: number;
	lifetimeGrantedAt?: number;
}

interface LifecycleCollection {
	createIndex(
		keys: Record<string, number>,
		options?: { unique?: boolean; sparse?: boolean }
	): Promise<unknown>;
	insertOne(doc: Record<string, unknown>): Promise<unknown>;
	findOne(filter: Record<string, unknown>): Promise<Record<string, unknown> | null>;
	find(
		filter: Record<string, unknown>,
		options?: { projection?: Record<string, number> }
	): {
		limit(n: number): { toArray(): Promise<Record<string, unknown>[]> };
		toArray(): Promise<Record<string, unknown>[]>;
	};
	updateOne(
		filter: Record<string, unknown>,
		update: Record<string, unknown>,
		options?: { upsert?: boolean }
	): Promise<unknown>;
	updateMany(filter: Record<string, unknown>, update: Record<string, unknown>): Promise<unknown>;
	findOneAndUpdate(
		filter: Record<string, unknown>,
		update: Record<string, unknown>,
		options?: { returnDocument?: 'before' | 'after' }
	): Promise<Record<string, unknown> | null>;
	countDocuments(filter: Record<string, unknown>): Promise<number>;
	deleteMany(filter: Record<string, unknown>): Promise<unknown>;
}

export interface LifecycleDb {
	collection(name: string): LifecycleCollection;
}

type Mailer = (input: SendMailInput) => Promise<{ id: string }>;

export interface DeliverDeps {
	send?: Mailer;
}

const indexPromises = new WeakMap<LifecycleDb, Promise<void>>();

export function ensureLifecycleIndexes(db: LifecycleDb) {
	let pending = indexPromises.get(db);
	if (!pending) {
		pending = (async () => {
			const emails = db.collection('lifecycle_emails');
			await emails.createIndex({ userId: 1, emailKey: 1 }, { unique: true });
			await emails.createIndex({ status: 1, failedAt: 1 });
			await emails.createIndex({ sentAt: -1 });
			await db.collection('users').createIndex({ createdDate: 1 });
			await db.collection('users').createIndex({ lifetimeGrantedAt: 1 }, { sparse: true });
		})().catch((error) => {
			indexPromises.delete(db);
			throw error;
		});
		indexPromises.set(db, pending);
	}
	return pending;
}

/** OAuth rows created before emailVerified existed are treated as verified, matching auth.ts. */
export async function backfillMissingEmailVerified(db: LifecycleDb) {
	return db
		.collection('users')
		.updateMany({ emailVerified: { $exists: false } }, { $set: { emailVerified: true } });
}

function isDuplicateKey(error: unknown) {
	return typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000;
}

async function loadUser(db: LifecycleDb, userId: string) {
	const user = await db.collection('users').findOne({ _id: userId });
	return user as UserDoc | null;
}

async function suppressionDoc(db: LifecycleDb, email: string) {
	return db.collection('email_suppressions').findOne({ _id: email });
}

async function userHasDiagram(db: LifecycleDb, userId: string) {
	const task = await db.collection('tasks').findOne({
		user_id: userId,
		description: { $regex: 'data-drawio=' }
	});
	return !!task;
}

export async function suppressionReason(
	db: LifecycleDb,
	user: UserDoc | null,
	def: EmailDef,
	now: number
): Promise<SkipReason | null> {
	if (!user) return 'user_deleted';
	const email = user.email?.trim().toLowerCase();
	if (!email) return 'no_email';
	if (user.emailVerified === false) return 'unverified';

	const suppression = await suppressionDoc(db, email);
	if (suppression?.scope === 'all') return 'bounced_or_complaint';

	if (def.classification === 'transactional') {
		if (user.role !== 'lifetime') return 'not_paid';
		if (typeof user.lifetimeGrantedAt !== 'number') return 'outside_window';
		const age = now - user.lifetimeGrantedAt;
		if (age < def.from || age >= def.to) return 'outside_window';
		const startAt = lifecycleStartAt();
		if (startAt && user.lifetimeGrantedAt < startAt) return 'before_rollout';
	} else {
		if (suppression?.scope === 'lifecycle') return 'unsubscribed';
		if (isLifetimeOrAdmin(user.role) || typeof user.lifetimeGrantedAt === 'number') return 'paid';
		if (typeof user.createdDate !== 'number') return 'outside_window';
		const age = now - user.createdDate;
		if (age < def.from || age >= def.to) return 'outside_window';
		const startAt = lifecycleStartAt();
		if (startAt && user.createdDate < startAt) return 'before_rollout';
		if (
			def.key === 'trial_diagrams_d2' &&
			process.env.LIFECYCLE_DIAGRAM_SMART_RULE === '1' &&
			(await userHasDiagram(db, `${user._id}`))
		) {
			return 'condition_false';
		}
	}

	const allowlist = lifecycleAllowlist();
	if (allowlist && !allowlist.includes(email)) return 'not_allowlisted';
	return null;
}

async function dailyCapReached(db: LifecycleDb, def: EmailDef, now: number) {
	if (def.classification !== 'lifecycle') return false;
	const start = new Date(now);
	start.setUTCHours(0, 0, 0, 0);
	const sent = await db.collection('lifecycle_emails').countDocuments({
		classification: 'lifecycle',
		status: 'sent',
		sentAt: { $gte: start }
	});
	return sent >= lifecycleDailyCap();
}

async function buildVars(
	db: LifecycleDb,
	user: UserDoc,
	def: EmailDef,
	now: number
): Promise<Vars> {
	const userId = `${user._id}`;
	const email = user.email!.trim().toLowerCase();
	const appUrl = appBaseUrl();
	const ctaUrl = withUtm(`${appUrl}${def.ctaPath}`, def.key);
	const docsUrl = withUtm(`${appUrl}/docs`, def.key);
	const card = await db.collection('tasks').findOne({ user_id: userId });
	const diagram = await userHasDiagram(db, userId);
	return {
		firstName: firstNameFrom(user.name),
		appUrl,
		ctaUrl,
		docsUrl,
		unsubscribeUrl: `${appUrl}/email/unsubscribe?token=${encodeURIComponent(signUnsub(email))}`,
		timeLeftPhrase:
			typeof user.createdDate === 'number' ? timeLeftPhrase(user.createdDate, now) : 'a few hours',
		hasCards: !!card,
		hasDiagram: diagram,
		physicalAddress: lifecyclePhysicalAddress()
	};
}

async function transmit(db: LifecycleDb, user: UserDoc, def: EmailDef, now: number, send: Mailer) {
	const userId = `${user._id}`;
	const vars = await buildVars(db, user, def, now);
	const rendered = renderEmail(def, vars);
	const headers: Record<string, string> | undefined =
		def.classification === 'lifecycle'
			? {
					'List-Unsubscribe': `<${vars.unsubscribeUrl}>`,
					'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'
				}
			: undefined;

	try {
		const { id } = await send({
			from: lifecycleFrom(),
			replyTo: lifecycleReplyTo(),
			to: user.email!.trim(),
			subject: rendered.subject,
			text: rendered.text,
			html: rendered.html,
			headers,
			tags: ['lifecycle-v1', def.classification, def.key],
			vars: { userId, emailKey: def.key }
		});
		await db
			.collection('lifecycle_emails')
			.updateOne(
				{ userId, emailKey: def.key },
				{ $set: { status: 'sent', sentAt: new Date(now), mailgunId: id } }
			);
		return { status: 'sent' as const };
	} catch (error) {
		await db.collection('lifecycle_emails').updateOne(
			{ userId, emailKey: def.key },
			{
				$set: {
					status: 'failed',
					failedAt: new Date(now),
					lastError: String(error).slice(0, 300)
				}
			}
		);
		return { status: 'failed' as const };
	}
}

async function finishSkippedClaim(
	db: LifecycleDb,
	userId: string,
	emailKey: EmailKey,
	reason: SkipReason,
	now: number,
	terminal: boolean
) {
	await db.collection('lifecycle_emails').updateOne(
		{ userId, emailKey },
		{
			$set: {
				status: 'failed',
				failedAt: new Date(now),
				lastError: reason,
				...(terminal ? { attempts: 3 } : {})
			}
		}
	);
}

/**
 * At-most-once send. A unique {userId, emailKey} insert is the claim.
 * Dry-run logs and writes nothing. A crash after the claim leaves `pending`;
 * the sweeper retires that row instead of sending it twice.
 */
export async function deliverLifecycleEmail(
	db: LifecycleDb,
	userId: string,
	emailKey: EmailKey,
	now = Date.now(),
	deps?: DeliverDeps
): Promise<SendResult> {
	await ensureLifecycleIndexes(db);
	const def = EMAILS[emailKey];
	const user = await loadUser(db, userId);
	const reason = await suppressionReason(db, user, def, now);
	if (reason) return { status: 'skipped', reason };
	if (await dailyCapReached(db, def, now)) return { status: 'skipped', reason: 'daily_cap' };

	if (isLifecycleDryRun()) {
		console.info(`[lifecycle][dry-run] would send ${emailKey} to ${userId}`);
		return { status: 'dry-run' };
	}

	const email = user!.email!.trim().toLowerCase();
	try {
		await db.collection('lifecycle_emails').insertOne({
			userId,
			emailKey,
			classification: def.classification,
			to: email,
			status: 'pending',
			attempts: 1,
			claimedAt: new Date(now)
		});
	} catch (error) {
		if (isDuplicateKey(error)) return { status: 'duplicate' };
		throw error;
	}

	return transmit(db, user!, def, now, deps?.send ?? sendMail);
}

/** Retry path: the row is already claimed. A closed window becomes a terminal failure. */
export async function redeliverClaimed(
	db: LifecycleDb,
	userId: string,
	emailKey: EmailKey,
	now = Date.now(),
	deps?: DeliverDeps
): Promise<SendResult> {
	const def = EMAILS[emailKey];
	const user = await loadUser(db, userId);
	const reason = await suppressionReason(db, user, def, now);
	if (reason) {
		await finishSkippedClaim(db, userId, emailKey, reason, now, true);
		return { status: 'skipped', reason };
	}
	if (await dailyCapReached(db, def, now)) {
		await finishSkippedClaim(db, userId, emailKey, 'daily_cap', now, false);
		return { status: 'skipped', reason: 'daily_cap' };
	}
	return transmit(db, user!, def, now, deps?.send ?? sendMail);
}

export async function sendLifecycleEmail(
	userId: string,
	emailKey: EmailKey,
	now = Date.now(),
	deps?: DeliverDeps
) {
	const db = (await mongoDbClient).db() as unknown as LifecycleDb;
	return deliverLifecycleEmail(db, userId, emailKey, now, deps);
}

export function shouldSendPaidWelcome(result: { ok: boolean; already?: boolean }) {
	return result.ok && result.already === false;
}

/** Called when grantLifetime has just recorded a new lifetime purchase. */
export async function notifyLifetimeGranted(
	userId: string,
	result: { ok: boolean; already?: boolean },
	now = Date.now(),
	deps?: DeliverDeps
) {
	if (!shouldSendPaidWelcome(result)) {
		return { status: 'skipped' as const, reason: 'not_a_new_grant' as const };
	}
	return sendLifecycleEmail(userId, 'paid_welcome', now, deps);
}

export const PAID_WELCOME_WINDOW_MS = 48 * HOUR_MS;
