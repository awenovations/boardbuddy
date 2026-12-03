import { describe, expect, it } from 'vitest';
import { isTrialExpired } from '$lib/server/entitlements';
import {
	TRIAL_MS,
	formatTrialEnd,
	shouldShowTrialBanner,
	trialBannerMessage,
	trialSnapshot,
	type TrialStats
} from './trial';

const empty: TrialStats = {
	cardCount: 0,
	diagramCount: 0,
	hasKey: false,
	keyUsed: false
};

const created = Date.parse('2026-06-01T12:00:00.000Z');

describe('trial window', () => {
	it('counts days in 24-hour buckets from createdDate', () => {
		expect(trialSnapshot(created, created, empty).day).toBe(1);
		expect(trialSnapshot(created, created + 86_400_000, empty).day).toBe(2);
		expect(trialSnapshot(created, created + 2 * 86_400_000, empty).day).toBe(3);
		expect(trialSnapshot(created, created + TRIAL_MS - 1, empty)).toMatchObject({
			day: 3,
			past72h: false
		});
		expect(trialSnapshot(created, created + TRIAL_MS, empty)).toMatchObject({
			day: 4,
			past72h: true
		});
	});

	it('uses the same 72-hour boundary as the paywall', () => {
		const ends = created + TRIAL_MS;
		expect(isTrialExpired({ createdDate: created, role: 'trial' }, ends)).toBe(false);
		expect(isTrialExpired({ createdDate: created, role: 'trial' }, ends + 1)).toBe(true);
		expect(isTrialExpired({ createdDate: created, role: 'admin' }, ends + 1)).toBe(false);
		expect(isTrialExpired({ createdDate: created, role: 'lifetime' }, ends + 1)).toBe(false);
		expect(trialSnapshot(created, ends - 1, empty).past72h).toBe(false);
		expect(trialSnapshot(created, ends, empty).past72h).toBe(true);
	});

	it('hides the banner for admin, lifetime, and a missing createdDate', () => {
		expect(shouldShowTrialBanner('admin', created)).toBe(false);
		expect(shouldShowTrialBanner('lifetime', created)).toBe(false);
		expect(shouldShowTrialBanner('trial', created)).toBe(true);
		expect(shouldShowTrialBanner(undefined, created)).toBe(true);
		expect(shouldShowTrialBanner('trial', undefined)).toBe(false);
		expect(shouldShowTrialBanner('trial', Number.NaN)).toBe(false);
	});
});

describe('trial copy', () => {
	it('uses the empty-board day 2 line when there are no cards', () => {
		const trial = trialSnapshot(created, created + 86_400_000, empty);
		expect(trialBannerMessage(trial).text).toBe(
			'Day 2 of 3. Create a card, move it across the board, and add a draw.io diagram. Keep it for $30, once.'
		);
	});

	it('includes cards, diagrams, and a connected agent on day 2', () => {
		const trial = trialSnapshot(created, created + 86_400_000 + 1, {
			cardCount: 2,
			diagramCount: 1,
			hasKey: true,
			keyUsed: true
		});
		expect(trialBannerMessage(trial).text).toBe(
			'Day 2 of 3. You have 2 cards, 1 diagram, and your agent is connected. Keep it all for $30, once.'
		);
	});

	it('formats the trial end in the requested time zone', () => {
		expect(formatTrialEnd(Date.UTC(2026, 0, 2, 15, 30), 'en-US', 'UTC')).toBe(
			'Your trial ends January 2, 2026 at 3:30 PM UTC.'
		);
	});
});
