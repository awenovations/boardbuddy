/** Trial length. Exactly 72 hours, the same window as the old `subDays(new Date(), 3)` paywall. */
export const TRIAL_MS = 3 * 24 * 60 * 60 * 1000;

export const PAYWALL_URL = 'https://boardbuddy.cloud/paywall';

export const TRIAL_ENDED_MESSAGE = `Trial ended. Unlock lifetime access at ${PAYWALL_URL} to continue.`;

export const EMAIL_UNVERIFIED_MESSAGE = 'Please confirm your email address first.';

const ENTITLED_ROLES = ['admin', 'lifetime'];

export function isLifetimeOrAdmin(role?: string | null) {
	return ENTITLED_ROLES.includes(role ?? 'trial');
}

/**
 * Active trial users stay inside the window. `admin` and `lifetime` never expire.
 * A missing role is a trial, matching `user.role ?? 'trial'` in the layout guard.
 * A missing `createdDate` is not treated as expired (the old numeric comparison was false too).
 */
export function isTrialExpired(
	user: { createdDate?: number | null; role?: string | null },
	now = Date.now()
) {
	if (isLifetimeOrAdmin(user.role)) return false;
	if (typeof user.createdDate !== 'number') return false;
	return user.createdDate < now - TRIAL_MS;
}

export function jsonBody(body: unknown, status: number) {
	return new Response(JSON.stringify(body), {
		status,
		headers: { 'Content-Type': 'application/json' }
	});
}

export function trialEndedBody() {
	return { error: TRIAL_ENDED_MESSAGE };
}

/** JSON-RPC error for an MCP session whose owner can no longer use the tools. */
export function trialEndedJsonRpc(id: string | number | null = null) {
	return {
		jsonrpc: '2.0' as const,
		id,
		error: {
			code: -32000,
			message: TRIAL_ENDED_MESSAGE
		}
	};
}

export type AccessDecision =
	| { ok: true }
	| { ok: false; status: 401 | 402 | 403; body: Record<string, unknown> };

/**
 * MCP and API-key access for a resolved owner.
 * A missing user is an invalid key (deleted accounts must not 500).
 * Unverified owners are forbidden. Expired trials are payment required.
 */
export function decideUserAccess(
	user: {
		createdDate?: number | null;
		role?: string | null;
		emailVerified?: boolean | null;
	} | null
): AccessDecision {
	if (!user) {
		return { ok: false, status: 401, body: { error: 'Invalid API key' } };
	}

	if (user.emailVerified === false) {
		return { ok: false, status: 403, body: { message: EMAIL_UNVERIFIED_MESSAGE } };
	}

	if (isTrialExpired(user)) {
		return { ok: false, status: 402, body: trialEndedBody() };
	}

	return { ok: true };
}

/** Normalize a user document for `decideUserAccess`. Missing emailVerified stays allowed. */
export function toAccessUser(doc: Record<string, unknown> | null) {
	if (!doc) return null;
	return {
		createdDate: typeof doc.createdDate === 'number' ? doc.createdDate : null,
		role: typeof doc.role === 'string' ? doc.role : null,
		emailVerified: typeof doc.emailVerified === 'boolean' ? doc.emailVerified : undefined
	};
}

/** 402 response for an expired-trial write, or null when the write may proceed. */
export function expiredTrialResponse(user: object | null | undefined) {
	if (!user) return null;
	const record = user as { createdDate?: unknown; role?: unknown };
	const createdDate = typeof record.createdDate === 'number' ? record.createdDate : null;
	const role = typeof record.role === 'string' ? record.role : null;
	if (!isTrialExpired({ createdDate, role })) return null;
	return jsonBody(trialEndedBody(), 402);
}
