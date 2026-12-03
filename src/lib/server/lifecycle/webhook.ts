import { createHmac, timingSafeEqual } from 'node:crypto';

const MAX_SKEW_SECONDS = 5 * 60;

export type SuppressionReason = 'hard_bounce' | 'complaint';

export function verifyMailgunSignature(
	signingKey: string,
	timestamp: string,
	token: string,
	signature: string,
	now = Date.now()
) {
	const seconds = Number(timestamp);
	if (!signingKey || !token || !signature || !Number.isFinite(seconds)) return false;
	if (Math.abs(now / 1000 - seconds) > MAX_SKEW_SECONDS) return false;

	const expected = createHmac('sha256', signingKey)
		.update(timestamp + token)
		.digest('hex');
	const a = Buffer.from(expected);
	const b = Buffer.from(signature);
	if (a.length !== b.length) return false;
	return timingSafeEqual(a, b);
}

export function classifyMailgunEvent(
	eventData: {
		event?: string;
		severity?: string;
		recipient?: string;
	} | null
) {
	const event = eventData?.event;
	if (event === 'complained') return 'complaint' as const;
	if (event === 'permanent_fail' || event === 'bounced') return 'hard_bounce' as const;
	if (event === 'failed' && eventData?.severity === 'permanent') return 'hard_bounce' as const;
	return null;
}

export interface MailgunWebhookBody {
	signature?: { timestamp?: string; token?: string; signature?: string };
	'event-data'?: { event?: string; severity?: string; recipient?: string };
}

export function readMailgunWebhook(body: MailgunWebhookBody, signingKey: string, now = Date.now()) {
	const signature = body.signature;
	const valid = verifyMailgunSignature(
		signingKey,
		signature?.timestamp ?? '',
		signature?.token ?? '',
		signature?.signature ?? '',
		now
	);
	if (!valid) return { ok: false as const, status: 406, error: 'Invalid signature' };

	const eventData = body['event-data'];
	const reason = classifyMailgunEvent(eventData ?? null);
	const recipient = eventData?.recipient?.trim().toLowerCase();
	if (!reason || !recipient) return { ok: true as const, ignored: true as const };

	return { ok: true as const, ignored: false as const, recipient, reason };
}
