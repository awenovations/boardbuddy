/* eslint-disable @typescript-eslint/no-explicit-any */
import { createHmac, timingSafeEqual } from 'node:crypto';
import mongoDbClient from '$lib/db/mongo';
import {
	emailButtonRow,
	emailCopyRow,
	escapeHtml,
	renderBoardBuddyEmail
} from '$lib/emails/layout';
import { isLifetimeOrAdmin } from '$lib/server/entitlements';
import { sendMail, type SendMailInput } from '$lib/server/mailer';
import { EMAILS, type Block, type EmailDef, type EmailKey, type Vars } from './lifecycle-emails';

const H = 3600e3;
const env = (name: string) => process.env[name]?.trim() || '';

export const replyTo = () => env('LIFECYCLE_REPLY_TO') || 'support@boardbuddy.cloud';
const fromAddr = () => env('LIFECYCLE_FROM') || 'Benjamin from BoardBuddy <ben@m.boardbuddy.cloud>';
const appUrl = () => (env('LIFECYCLE_APP_URL') || 'https://boardbuddy.cloud').replace(/\/$/, '');
const dryRun = () => process.env.LIFECYCLE_DRY_RUN !== 'false';
const startAt = () => {
	const n = Number(process.env.LIFECYCLE_START_AT ?? 0);
	return Number.isFinite(n) && n > 0 ? n : 0;
};
const dailyCap = () => {
	const n = Number(process.env.LIFECYCLE_DAILY_CAP ?? 60);
	return Number.isFinite(n) && n >= 0 ? n : 60;
};
const allowlist = () => {
	const raw = process.env.LIFECYCLE_ALLOWLIST;
	if (!raw?.trim()) return null;
	return raw
		.split(',')
		.map((s) => s.trim().toLowerCase())
		.filter(Boolean);
};
function unsubSecret() {
	const secret = process.env.LIFECYCLE_UNSUB_SECRET || process.env.EMAIL_UNSUBSCRIBE_SECRET;
	if (secret) return secret;
	if (process.env.NODE_ENV === 'production' && !dryRun()) {
		throw new Error('LIFECYCLE_UNSUB_SECRET is required when LIFECYCLE_DRY_RUN is false');
	}
	return 'dev-lifecycle-unsub-secret';
}

export function firstNameFrom(name?: string | null) {
	const trimmed = (name ?? '').trim();
	if (!trimmed || trimmed.startsWith('appleUser-')) return 'there';
	return trimmed.split(/\s+/)[0] || 'there';
}

export function timeLeftPhrase(created: number, now: number) {
	return created + 72 * H - now >= 10 * H ? 'about 12 hours' : 'a few hours';
}

const ORDER: EmailKey[] = [
	'trial_welcome_d0',
	'trial_diagrams_d2',
	'trial_ending_h60',
	'winback_d5'
];
export function dueKey(age: number): EmailKey | null {
	if (!Number.isFinite(age) || age < 0) return null;
	return ORDER.find((key) => age >= EMAILS[key].from && age < EMAILS[key].to) ?? null;
}

function visible(block: Block, vars: Vars) {
	if (!block.when) return true;
	return block.when === 'hasCards' ? vars.hasCards : vars.hasDiagram;
}

function footer(def: EmailDef, vars: Vars) {
	const lines = ['BoardBuddy · boardbuddy.cloud', 'support@boardbuddy.cloud'];
	const site = escapeHtml(vars.appUrl);
	let html = `BoardBuddy · <a class="inline" href="${site}">boardbuddy.cloud</a><br><a class="inline" href="mailto:support@boardbuddy.cloud">support@boardbuddy.cloud</a>`;
	if (def.classification === 'lifecycle') {
		lines.push(`Unsubscribe from trial emails: ${vars.unsubscribeUrl}`);
		html += `<br>Unsubscribe from trial emails: <a class="inline" href="${escapeHtml(vars.unsubscribeUrl)}">unsubscribe</a>`;
	}
	return { text: `--\n${lines.join('\n')}`, html };
}

function blockText(block: Block, def: EmailDef, vars: Vars) {
	if (block.t === 'p' || block.t === 'ps') return block.s;
	if (block.t === 'ul') return block.items.map((item) => `- ${item}`).join('\n');
	if (block.t === 'ol') return block.items.map((item, i) => `${i + 1}. ${item}`).join('\n');
	if (block.t === 'cta') return `${def.ctaLabel}: ${vars.ctaUrl}`;
	return 'Benjamin\nFounder, BoardBuddy';
}

function blockHtml(block: Block, def: EmailDef, vars: Vars) {
	if (block.t === 'cta') return emailButtonRow(vars.ctaUrl, def.ctaLabel);
	if (block.t === 'sig') return emailCopyRow('Benjamin<br>Founder, BoardBuddy');
	if (block.t === 'ul' || block.t === 'ol') {
		const items = block.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('');
		return emailCopyRow(`<${block.t} style="margin:0;padding-left:22px;">${items}</${block.t}>`);
	}
	return emailCopyRow(block.html ?? escapeHtml(block.s));
}

export function renderEmail(def: EmailDef, vars: Vars) {
	const blocks = def.blocks(vars).filter((block) => visible(block, vars));
	const foot = footer(def, vars);
	const subject = def.subject(vars);
	return {
		subject,
		text: blocks.map((block) => blockText(block, def, vars)).join('\n\n') + '\n\n' + foot.text,
		html: renderBoardBuddyEmail({
			title: subject,
			preheader: def.preheader,
			bodyHtml: blocks.map((block) => blockHtml(block, def, vars)).join(''),
			footerHtml: foot.html
		})
	};
}

const mac = (payload: string) =>
	createHmac('sha256', unsubSecret()).update(payload).digest('base64url');
export function signUnsub(email: string) {
	const payload = Buffer.from(
		JSON.stringify({ e: email.trim().toLowerCase(), s: 'lifecycle', v: 1 })
	).toString('base64url');
	return `${payload}.${mac(payload)}`;
}
export function verifyUnsub(token?: string | null) {
	const [payload, signature, extra] = (token ?? '').split('.');
	if (!payload || !signature || extra) return null;
	const a = Buffer.from(mac(payload));
	const b = Buffer.from(signature);
	if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
	try {
		const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString());
		if (parsed?.s !== 'lifecycle' || parsed?.v !== 1 || typeof parsed.e !== 'string') return null;
		return parsed as { e: string; s: string; v: number };
	} catch {
		return null;
	}
}
export const maskEmail = (email: string) => {
	const masked = email.replace(/^(.).*(@.*)$/, '$1***$2');
	return masked === email ? '***' : masked;
};

export function readMailgunWebhook(body: any, key: string, now = Date.now()) {
	const sig = body?.signature ?? {};
	const seconds = Number(sig.timestamp);
	const fresh = Number.isFinite(seconds) && Math.abs(now / 1000 - seconds) <= 300;
	const expected =
		key && sig.token
			? createHmac('sha256', key)
					.update(String(sig.timestamp) + sig.token)
					.digest('hex')
			: '';
	const a = Buffer.from(expected);
	const b = Buffer.from(String(sig.signature ?? ''));
	if (!fresh || !a.length || a.length !== b.length || !timingSafeEqual(a, b)) {
		return { ok: false as const, status: 406, error: 'Invalid signature' };
	}
	const event = body?.['event-data'];
	const recipient = event?.recipient?.trim().toLowerCase();
	const reason =
		event?.event === 'complained'
			? 'complaint'
			: event?.event === 'permanent_fail' ||
				  event?.event === 'bounced' ||
				  (event?.event === 'failed' && event?.severity === 'permanent')
				? 'hard_bounce'
				: null;
	if (!reason || !recipient) return { ok: true as const, ignored: true as const };
	return { ok: true as const, ignored: false as const, recipient, reason };
}

type Db = { collection(name: string): any };
type Send = (input: SendMailInput) => Promise<{ id: string }>;

async function skipReason(db: Db, user: any, def: EmailDef, now: number) {
	if (!user) return 'user_deleted';
	const email = user.email?.trim().toLowerCase();
	if (!email) return 'no_email';
	if (user.emailVerified === false) return 'unverified';
	const ban = await db.collection('email_suppressions').findOne({ _id: email });
	if (ban?.scope === 'all') return 'bounced_or_complaint';
	const began = startAt();
	if (def.classification === 'transactional') {
		if (user.role !== 'lifetime') return 'not_paid';
		if (typeof user.lifetimeGrantedAt !== 'number') return 'outside_window';
		const age = now - user.lifetimeGrantedAt;
		if (age < def.from || age >= def.to) return 'outside_window';
		if (began && user.lifetimeGrantedAt < began) return 'before_rollout';
	} else {
		if (ban?.scope === 'lifecycle') return 'unsubscribed';
		if (isLifetimeOrAdmin(user.role) || typeof user.lifetimeGrantedAt === 'number') return 'paid';
		if (typeof user.createdDate !== 'number') return 'outside_window';
		const age = now - user.createdDate;
		if (age < def.from || age >= def.to) return 'outside_window';
		if (began && user.createdDate < began) return 'before_rollout';
	}
	const list = allowlist();
	if (list && !list.includes(email)) return 'not_allowlisted';
	return null;
}

const indexed = new WeakMap<Db, Promise<void>>();
function indexes(db: Db) {
	let pending = indexed.get(db);
	if (!pending) {
		pending = (async () => {
			const rows = db.collection('lifecycle_emails');
			await rows.createIndex({ userId: 1, emailKey: 1 }, { unique: true });
			await rows.createIndex({ status: 1, failedAt: 1 });
			await rows.createIndex({ sentAt: -1 });
			await db.collection('users').createIndex({ createdDate: 1 });
			await db.collection('users').createIndex({ lifetimeGrantedAt: 1 }, { sparse: true });
		})();
		indexed.set(db, pending);
	}
	return pending;
}

async function varsFor(db: Db, user: any, def: EmailDef, now: number): Promise<Vars> {
	const id = `${user._id}`;
	const email = user.email.trim().toLowerCase();
	const base = appUrl();
	const link = (path: string) => {
		const url = new URL(base + path);
		url.searchParams.set('utm_source', 'lifecycle');
		url.searchParams.set('utm_medium', 'email');
		url.searchParams.set('utm_campaign', def.key);
		return url.toString();
	};
	const card = await db.collection('tasks').findOne({ user_id: id });
	const diagram = await db
		.collection('tasks')
		.findOne({ user_id: id, description: { $regex: 'data-drawio=' } });
	return {
		firstName: firstNameFrom(user.name),
		appUrl: base,
		ctaUrl: link(def.ctaPath),
		docsUrl: link('/docs'),
		unsubscribeUrl: `${base}/email/unsubscribe?token=${encodeURIComponent(signUnsub(email))}`,
		timeLeftPhrase:
			typeof user.createdDate === 'number' ? timeLeftPhrase(user.createdDate, now) : 'a few hours',
		hasCards: !!card,
		hasDiagram: !!diagram
	};
}

async function transmit(db: Db, user: any, def: EmailDef, now: number, send: Send) {
	const id = `${user._id}`;
	const vars = await varsFor(db, user, def, now);
	const rendered = renderEmail(def, vars);
	const headers =
		def.classification === 'lifecycle'
			? {
					'List-Unsubscribe': `<${vars.unsubscribeUrl}>`,
					'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'
				}
			: undefined;
	try {
		const sent = await send({
			from: fromAddr(),
			replyTo: replyTo(),
			to: user.email.trim(),
			subject: rendered.subject,
			text: rendered.text,
			html: rendered.html,
			headers,
			tags: ['lifecycle-v1', def.classification, def.key],
			vars: { userId: id, emailKey: def.key }
		});
		await db
			.collection('lifecycle_emails')
			.updateOne(
				{ userId: id, emailKey: def.key },
				{ $set: { status: 'sent', sentAt: new Date(now), mailgunId: sent.id } }
			);
		return { status: 'sent' as const };
	} catch (error) {
		await db
			.collection('lifecycle_emails')
			.updateOne(
				{ userId: id, emailKey: def.key },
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

function dup(error: unknown) {
	return typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000;
}

export async function deliverLifecycleEmail(
	db: Db,
	userId: string,
	emailKey: EmailKey,
	now = Date.now(),
	send?: Send
) {
	await indexes(db);
	const def = EMAILS[emailKey];
	const user = await db.collection('users').findOne({ _id: userId });
	const reason = await skipReason(db, user, def, now);
	if (reason) return { status: 'skipped' as const, reason };
	if (def.classification === 'lifecycle') {
		const day = new Date(now);
		day.setUTCHours(0, 0, 0, 0);
		const sent = await db
			.collection('lifecycle_emails')
			.countDocuments({ classification: 'lifecycle', status: 'sent', sentAt: { $gte: day } });
		if (sent >= dailyCap()) return { status: 'skipped' as const, reason: 'daily_cap' };
	}
	if (dryRun()) {
		console.info(`[lifecycle][dry-run] would send ${emailKey} to ${userId}`);
		return { status: 'dry-run' as const };
	}
	try {
		await db.collection('lifecycle_emails').insertOne({
			userId,
			emailKey,
			classification: def.classification,
			to: user.email.trim().toLowerCase(),
			status: 'pending',
			attempts: 1,
			claimedAt: new Date(now)
		});
	} catch (error) {
		if (dup(error)) return { status: 'duplicate' as const };
		throw error;
	}
	return transmit(db, user, def, now, send ?? sendMail);
}

export async function sendLifecycleEmail(
	userId: string,
	emailKey: EmailKey,
	now = Date.now(),
	send?: Send
) {
	return deliverLifecycleEmail((await mongoDbClient).db(), userId, emailKey, now, send);
}

export function notifyLifetimeGranted(
	userId: string,
	result: { ok: boolean; already?: boolean },
	now = Date.now()
) {
	if (!result.ok || result.already !== false)
		return Promise.resolve({ status: 'skipped' as const, reason: 'not_a_new_grant' });
	return sendLifecycleEmail(userId, 'paid_welcome', now);
}

async function redeliver(db: Db, userId: string, emailKey: EmailKey, now: number) {
	const def = EMAILS[emailKey];
	const user = await db.collection('users').findOne({ _id: userId });
	const reason = await skipReason(db, user, def, now);
	if (reason) {
		await db
			.collection('lifecycle_emails')
			.updateOne(
				{ userId, emailKey },
				{ $set: { status: 'failed', failedAt: new Date(now), lastError: reason, attempts: 3 } }
			);
		return;
	}
	await transmit(db, user, def, now, sendMail);
}

export async function lifecycleTick(db: Db, now = Date.now(), send?: Send) {
	const since = Math.max(startAt(), now - 168 * H);
	const users = await db
		.collection('users')
		.find({
			createdDate: { $gte: since },
			role: { $nin: ['lifetime', 'admin'] },
			emailVerified: { $ne: false }
		})
		.limit(500)
		.toArray();
	const ids = users.map((user: any) => `${user._id}`);
	const existing = ids.length
		? await db
				.collection('lifecycle_emails')
				.find({ userId: { $in: ids } })
				.toArray()
		: [];
	const done = new Set(existing.map((row: any) => `${row.userId}:${row.emailKey}`));
	let sent = 0;
	for (const user of users) {
		if (typeof user.createdDate !== 'number') continue;
		const key = dueKey(now - user.createdDate);
		if (!key || done.has(`${user._id}:${key}`)) continue;
		const result = await deliverLifecycleEmail(db, `${user._id}`, key, now, send);
		if (result.status === 'sent' && ++sent >= 25) break;
	}
	const paidSince = Math.max(startAt(), now - 48 * H);
	const buyers = await db
		.collection('users')
		.find({ role: 'lifetime', lifetimeGrantedAt: { $gte: paidSince } })
		.limit(100)
		.toArray();
	const paid = buyers.length
		? await db
				.collection('lifecycle_emails')
				.find({
					userId: { $in: buyers.map((user: any) => `${user._id}`) },
					emailKey: 'paid_welcome'
				})
				.toArray()
		: [];
	const welcomed = new Set(paid.map((row: any) => `${row.userId}`));
	for (const buyer of buyers) {
		if (!welcomed.has(`${buyer._id}`))
			await deliverLifecycleEmail(db, `${buyer._id}`, 'paid_welcome', now, send);
	}
	if (!dryRun()) {
		const retryBefore = new Date(now - 15 * 60 * 1000);
		const failed = await db
			.collection('lifecycle_emails')
			.find({ status: 'failed', attempts: { $lt: 3 }, failedAt: { $lt: retryBefore } })
			.limit(10)
			.toArray();
		for (const row of failed) {
			const claimed = await db
				.collection('lifecycle_emails')
				.findOneAndUpdate(
					{ userId: row.userId, emailKey: row.emailKey, status: 'failed', attempts: { $lt: 3 } },
					{ $set: { status: 'pending', claimedAt: new Date(now) }, $inc: { attempts: 1 } },
					{ returnDocument: 'after' }
				);
			if (claimed) await redeliver(db, `${row.userId}`, row.emailKey, now);
		}
	}
	await db
		.collection('lifecycle_emails')
		.updateMany(
			{ status: 'pending', claimedAt: { $lt: new Date(now - 10 * 60 * 1000) } },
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

export async function backfillMissingEmailVerified(db: Db) {
	return db
		.collection('users')
		.updateMany({ emailVerified: { $exists: false } }, { $set: { emailVerified: true } });
}

let started = false;
let running = false;
export function startLifecycleScheduler() {
	if (started || process.env.LIFECYCLE_EMAILS_ENABLED !== '1') return;
	started = true;
	const run = async () => {
		if (running) return;
		running = true;
		try {
			const db = (await mongoDbClient).db();
			await indexes(db);
			await lifecycleTick(db);
		} catch (error) {
			console.error('lifecycle tick failed', error);
		} finally {
			running = false;
		}
	};
	void run();
	setInterval(run, 15 * 60 * 1000).unref();
}

export async function bootLifecycle() {
	const db = (await mongoDbClient).db();
	await backfillMissingEmailVerified(db);
	startLifecycleScheduler();
}
