const SAFE_REDIRECT = /^\/(?:app|paywall)(?:\/[A-Za-z0-9._~%-]*)*(?:\?[A-Za-z0-9._~%=&-]*)?$/;

/** Relative in-app path. Rejects protocol-relative and off-site return URLs. */
export function safeInternalRedirect(value: string | null | undefined, fallback = '/app') {
	if (!value || !SAFE_REDIRECT.test(value)) return fallback;
	return value;
}
