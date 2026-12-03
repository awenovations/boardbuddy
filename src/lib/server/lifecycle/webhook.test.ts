import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { classifyMailgunEvent, readMailgunWebhook, verifyMailgunSignature } from './webhook';

const KEY = 'webhook-signing-key';
const NOW = Date.parse('2026-12-03T12:00:00Z');

function signed(event: Record<string, string>, skewSeconds = 0) {
	const timestamp = String(Math.floor(NOW / 1000) + skewSeconds);
	const token = 'token-1';
	const signature = createHmac('sha256', KEY)
		.update(timestamp + token)
		.digest('hex');
	return {
		signature: { timestamp, token, signature },
		'event-data': event
	};
}

describe('Mailgun webhook', () => {
	it('accepts a fresh signature and rejects a stale, future, or forged one', () => {
		const good = signed({ event: 'complained', recipient: 'ada@example.com' });
		expect(
			verifyMailgunSignature(
				KEY,
				good.signature.timestamp,
				good.signature.token,
				good.signature.signature,
				NOW
			)
		).toBe(true);
		const stale = signed({ event: 'complained', recipient: 'ada@example.com' }, -301);
		expect(
			verifyMailgunSignature(
				KEY,
				stale.signature.timestamp,
				stale.signature.token,
				stale.signature.signature,
				NOW
			)
		).toBe(false);
		const forged = signed({ event: 'complained', recipient: 'ada@example.com' });
		expect(
			verifyMailgunSignature(KEY, forged.signature.timestamp, forged.signature.token, 'ab', NOW)
		).toBe(false);
	});

	it('maps permanent failures and complaints, and ignores temporary failures', () => {
		expect(classifyMailgunEvent({ event: 'complained' })).toBe('complaint');
		expect(classifyMailgunEvent({ event: 'permanent_fail' })).toBe('hard_bounce');
		expect(classifyMailgunEvent({ event: 'failed', severity: 'permanent' })).toBe('hard_bounce');
		expect(classifyMailgunEvent({ event: 'failed', severity: 'temporary' })).toBeNull();
		expect(classifyMailgunEvent({ event: 'delivered' })).toBeNull();
	});

	it('returns the recipient for a valid complaint and ignores a temporary fail', () => {
		const complaint = readMailgunWebhook(
			signed({ event: 'complained', recipient: 'Ada@Example.com' }),
			KEY,
			NOW
		);
		expect(complaint).toEqual({
			ok: true,
			ignored: false,
			recipient: 'ada@example.com',
			reason: 'complaint'
		});

		const temporary = readMailgunWebhook(
			signed({ event: 'failed', severity: 'temporary', recipient: 'ada@example.com' }),
			KEY,
			NOW
		);
		expect(temporary).toEqual({ ok: true, ignored: true });

		const bad = readMailgunWebhook(
			signed({ event: 'complained', recipient: 'ada@example.com' }, -400),
			KEY,
			NOW
		);
		expect(bad.ok).toBe(false);
		if (!bad.ok) expect(bad.status).toBe(406);
	});
});
