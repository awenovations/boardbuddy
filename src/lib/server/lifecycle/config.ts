/**
 * Lifecycle email configuration.
 *
 * Dry-run stays on unless LIFECYCLE_DRY_RUN is the string "false".
 * Unsetting the variable, "true", "1", or "0" all keep dry-run on, so a deploy
 * cannot send real lifecycle mail until that switch is flipped on purpose.
 */

export const DEFAULT_LIFECYCLE_FROM = 'Benjamin from BoardBuddy <ben@m.boardbuddy.cloud>';
export const DEFAULT_LIFECYCLE_REPLY_TO = 'ben@knoxes.email';
export const DEFAULT_PHYSICAL_ADDRESS = '[VERIFY physical address]';
export const DEFAULT_APP_URL = 'https://boardbuddy.cloud';
export const DEFAULT_DAILY_CAP = 60;

/** Used only when a real secret is not required (dev, test, and dry-run). */
export const DEV_UNSUBSCRIBE_SECRET = 'dev-lifecycle-unsub-secret';

export function lifecycleFrom() {
	return process.env.LIFECYCLE_FROM?.trim() || DEFAULT_LIFECYCLE_FROM;
}

export function lifecycleReplyTo() {
	return process.env.LIFECYCLE_REPLY_TO?.trim() || DEFAULT_LIFECYCLE_REPLY_TO;
}

export function lifecyclePhysicalAddress() {
	return process.env.LIFECYCLE_PHYSICAL_ADDRESS?.trim() || DEFAULT_PHYSICAL_ADDRESS;
}

export function appBaseUrl() {
	return (process.env.LIFECYCLE_APP_URL?.trim() || DEFAULT_APP_URL).replace(/\/$/, '');
}

/** Master switch for the in-process scheduler. Inline sends still honor dry-run. */
export function lifecycleEmailsEnabled() {
	return process.env.LIFECYCLE_EMAILS_ENABLED === '1';
}

export function isLifecycleDryRun() {
	return process.env.LIFECYCLE_DRY_RUN !== 'false';
}

export function lifecycleStartAt() {
	const parsed = Number(process.env.LIFECYCLE_START_AT ?? 0);
	return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function lifecycleDailyCap() {
	const parsed = Number(process.env.LIFECYCLE_DAILY_CAP ?? DEFAULT_DAILY_CAP);
	return Number.isFinite(parsed) && parsed >= 0 ? parsed : DEFAULT_DAILY_CAP;
}

/** Null means everyone (no staged rollout). An empty list blocks every address. */
export function lifecycleAllowlist(): string[] | null {
	const raw = process.env.LIFECYCLE_ALLOWLIST;
	if (raw == null || raw.trim() === '') return null;
	return raw
		.split(',')
		.map((entry) => entry.trim().toLowerCase())
		.filter(Boolean);
}

export function unsubscribeSecret() {
	const configured = process.env.LIFECYCLE_UNSUB_SECRET || process.env.EMAIL_UNSUBSCRIBE_SECRET;
	if (configured) return configured;

	const liveProduction = process.env.NODE_ENV === 'production' && !isLifecycleDryRun();
	if (liveProduction) {
		throw new Error('LIFECYCLE_UNSUB_SECRET is required when LIFECYCLE_DRY_RUN is false');
	}

	return DEV_UNSUBSCRIBE_SECRET;
}
