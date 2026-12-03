import { createHmac, timingSafeEqual } from 'node:crypto';
import { unsubscribeSecret } from './config';

export interface UnsubPayload {
	e: string;
	s: string;
	v: number;
}

function mac(payload: string, secret = unsubscribeSecret()) {
	return createHmac('sha256', secret).update(payload).digest('base64url');
}

export function signUnsub(email: string) {
	const payload = Buffer.from(
		JSON.stringify({ e: email.trim().toLowerCase(), s: 'lifecycle', v: 1 })
	).toString('base64url');
	return `${payload}.${mac(payload)}`;
}

export function verifyUnsub(token: string | null | undefined): UnsubPayload | null {
	const [payload, signature, extra] = (token ?? '').split('.');
	if (!payload || !signature || extra) return null;

	const expected = Buffer.from(mac(payload));
	const actual = Buffer.from(signature);
	if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;

	try {
		const parsed = JSON.parse(
			Buffer.from(payload, 'base64url').toString()
		) as Partial<UnsubPayload>;
		if (typeof parsed.e !== 'string' || !parsed.e.includes('@')) return null;
		if (parsed.s !== 'lifecycle' || parsed.v !== 1) return null;
		return { e: parsed.e, s: parsed.s, v: parsed.v };
	} catch {
		return null;
	}
}

export function maskEmail(email: string) {
	const masked = email.replace(/^(.).*(@.*)$/, '$1***$2');
	return masked === email ? '***' : masked;
}
