import { afterEach, describe, expect, it } from 'vitest';
import {
	DEFAULT_LIFECYCLE_FROM,
	DEFAULT_LIFECYCLE_REPLY_TO,
	DEFAULT_PHYSICAL_ADDRESS,
	DEV_UNSUBSCRIBE_SECRET,
	isLifecycleDryRun,
	lifecycleAllowlist,
	lifecycleDailyCap,
	lifecycleFrom,
	lifecyclePhysicalAddress,
	lifecycleReplyTo,
	unsubscribeSecret
} from './config';

const KEYS = [
	'LIFECYCLE_DRY_RUN',
	'LIFECYCLE_FROM',
	'LIFECYCLE_REPLY_TO',
	'LIFECYCLE_PHYSICAL_ADDRESS',
	'LIFECYCLE_DAILY_CAP',
	'LIFECYCLE_ALLOWLIST',
	'LIFECYCLE_UNSUB_SECRET',
	'EMAIL_UNSUBSCRIBE_SECRET',
	'NODE_ENV'
] as const;

const saved = new Map(KEYS.map((key) => [key, process.env[key]]));

afterEach(() => {
	for (const key of KEYS) {
		const value = saved.get(key);
		if (value === undefined) delete process.env[key];
		else process.env[key] = value;
	}
});

describe('lifecycle config', () => {
	it('stays in dry-run unless the value is exactly false', () => {
		delete process.env.LIFECYCLE_DRY_RUN;
		expect(isLifecycleDryRun()).toBe(true);
		process.env.LIFECYCLE_DRY_RUN = 'true';
		expect(isLifecycleDryRun()).toBe(true);
		process.env.LIFECYCLE_DRY_RUN = '1';
		expect(isLifecycleDryRun()).toBe(true);
		process.env.LIFECYCLE_DRY_RUN = '0';
		expect(isLifecycleDryRun()).toBe(true);
		process.env.LIFECYCLE_DRY_RUN = 'false';
		expect(isLifecycleDryRun()).toBe(false);
	});

	it('uses the founder sender, reply-to, and a visible address placeholder', () => {
		delete process.env.LIFECYCLE_FROM;
		delete process.env.LIFECYCLE_REPLY_TO;
		delete process.env.LIFECYCLE_PHYSICAL_ADDRESS;
		expect(lifecycleFrom()).toBe(DEFAULT_LIFECYCLE_FROM);
		expect(lifecycleReplyTo()).toBe(DEFAULT_LIFECYCLE_REPLY_TO);
		expect(lifecyclePhysicalAddress()).toBe(DEFAULT_PHYSICAL_ADDRESS);
		expect(DEFAULT_PHYSICAL_ADDRESS).toContain('[VERIFY physical address]');
		process.env.LIFECYCLE_PHYSICAL_ADDRESS = '1 Market St, San Francisco, CA';
		expect(lifecyclePhysicalAddress()).toBe('1 Market St, San Francisco, CA');
	});

	it('parses the allow-list and daily cap', () => {
		delete process.env.LIFECYCLE_ALLOWLIST;
		expect(lifecycleAllowlist()).toBeNull();
		process.env.LIFECYCLE_ALLOWLIST = ' Ada@Example.com, ben@knoxes.email ';
		expect(lifecycleAllowlist()).toEqual(['ada@example.com', 'ben@knoxes.email']);
		delete process.env.LIFECYCLE_DAILY_CAP;
		expect(lifecycleDailyCap()).toBe(60);
		process.env.LIFECYCLE_DAILY_CAP = '15';
		expect(lifecycleDailyCap()).toBe(15);
	});

	it('falls back to a dev secret and requires one for live production', () => {
		delete process.env.LIFECYCLE_UNSUB_SECRET;
		delete process.env.EMAIL_UNSUBSCRIBE_SECRET;
		process.env.NODE_ENV = 'test';
		process.env.LIFECYCLE_DRY_RUN = 'false';
		expect(unsubscribeSecret()).toBe(DEV_UNSUBSCRIBE_SECRET);

		process.env.EMAIL_UNSUBSCRIBE_SECRET = 'alias-secret-value';
		expect(unsubscribeSecret()).toBe('alias-secret-value');
		process.env.LIFECYCLE_UNSUB_SECRET = 'primary-secret-value';
		expect(unsubscribeSecret()).toBe('primary-secret-value');

		delete process.env.LIFECYCLE_UNSUB_SECRET;
		delete process.env.EMAIL_UNSUBSCRIBE_SECRET;
		process.env.NODE_ENV = 'production';
		process.env.LIFECYCLE_DRY_RUN = 'false';
		expect(() => unsubscribeSecret()).toThrow(/LIFECYCLE_UNSUB_SECRET/);

		process.env.LIFECYCLE_DRY_RUN = 'true';
		expect(unsubscribeSecret()).toBe(DEV_UNSUBSCRIBE_SECRET);
	});
});
