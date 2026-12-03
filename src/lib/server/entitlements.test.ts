import { describe, expect, it } from 'vitest';
import {
	EMAIL_UNVERIFIED_MESSAGE,
	PAYWALL_URL,
	TRIAL_ENDED_MESSAGE,
	TRIAL_MS,
	decideUserAccess,
	expiredTrialResponse,
	isLifetimeOrAdmin,
	isTrialExpired,
	trialEndedJsonRpc
} from './entitlements';

const NOW = 1_700_000_000_000;

describe('isTrialExpired', () => {
	it('treats a missing role as a trial and expires it after 72 hours', () => {
		expect(isLifetimeOrAdmin(undefined)).toBe(false);
		expect(isLifetimeOrAdmin('trial')).toBe(false);
		expect(isLifetimeOrAdmin('lifetime')).toBe(true);
		expect(isLifetimeOrAdmin('admin')).toBe(true);

		expect(isTrialExpired({ createdDate: NOW - TRIAL_MS }, NOW)).toBe(false);
		expect(isTrialExpired({ createdDate: NOW - TRIAL_MS - 1 }, NOW)).toBe(true);
		expect(isTrialExpired({ createdDate: NOW }, NOW)).toBe(false);
	});

	it('never expires admin or lifetime, including a mistyped role that is not those values', () => {
		expect(isTrialExpired({ createdDate: 0, role: 'admin' }, NOW)).toBe(false);
		expect(isTrialExpired({ createdDate: 0, role: 'lifetime' }, NOW)).toBe(false);
		expect(isTrialExpired({ createdDate: 0, role: 'Lifetime' }, NOW)).toBe(true);
		expect(isTrialExpired({ createdDate: 0, role: null }, NOW)).toBe(true);
	});

	it('does not treat a missing createdDate as expired', () => {
		expect(isTrialExpired({ role: 'trial' }, NOW)).toBe(false);
	});
});

describe('decideUserAccess', () => {
	it('hides a deleted user behind the invalid-key response', () => {
		expect(decideUserAccess(null)).toEqual({
			ok: false,
			status: 401,
			body: { error: 'Invalid API key' }
		});
	});

	it('blocks an unverified owner with the existing confirmation message', () => {
		const decision = decideUserAccess({
			createdDate: NOW,
			role: 'trial',
			emailVerified: false
		});
		expect(decision).toEqual({
			ok: false,
			status: 403,
			body: { message: EMAIL_UNVERIFIED_MESSAGE }
		});
	});

	it('returns 402 with the paywall URL once the trial has ended', () => {
		const decision = decideUserAccess({ createdDate: NOW - TRIAL_MS - 1, role: null });
		expect(decision.ok).toBe(false);
		if (!decision.ok) {
			expect(decision.status).toBe(402);
			expect(JSON.stringify(decision.body)).toContain(PAYWALL_URL);
			expect(decision.body).toEqual({ error: TRIAL_ENDED_MESSAGE });
		}
	});

	it('allows an active trial and a lifetime account', () => {
		const fresh = Date.now();
		expect(decideUserAccess({ createdDate: fresh, emailVerified: true }).ok).toBe(true);
		expect(decideUserAccess({ createdDate: fresh }).ok).toBe(true);
		expect(decideUserAccess({ createdDate: 0, role: 'lifetime' }).ok).toBe(true);
	});

	it('uses the same 402 body for task writes and a JSON-RPC error for MCP sessions', async () => {
		const response = expiredTrialResponse({ createdDate: NOW - TRIAL_MS - 1 });
		expect(response?.status).toBe(402);
		expect(await response?.json()).toEqual({ error: TRIAL_ENDED_MESSAGE });
		expect(expiredTrialResponse({ createdDate: NOW, role: 'admin' })).toBeNull();

		const rpc = trialEndedJsonRpc(7);
		expect(rpc.error.code).toBe(-32000);
		expect(rpc.error.message).toContain(PAYWALL_URL);
		expect(rpc.id).toBe(7);
	});
});
