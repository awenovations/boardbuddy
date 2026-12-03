const CANONICAL_ORIGIN = 'https://boardbuddy.cloud';
const APEX_HOST = 'boardbuddy.cloud';
const WWW_HOST = 'www.boardbuddy.cloud';

function firstHeader(value) {
	if (Array.isArray(value)) return value[0] ?? '';
	return value ?? '';
}

function hostnameOf(value) {
	const raw = firstHeader(value).split(',')[0].trim().toLowerCase();
	if (raw.startsWith('[')) {
		const end = raw.indexOf(']');
		return end === -1 ? raw : raw.slice(0, end + 1);
	}
	return raw.replace(/:\d+$/, '');
}

/**
 * Location for a 301 to https://boardbuddy.cloud, or null when the request is already canonical
 * or is not one of the public hosts (local dev stays untouched).
 *
 * @param {{ headers?: Record<string, string | string[] | undefined>, protocol?: string, originalUrl?: string, url?: string }} req
 * @returns {string | null}
 */
export function canonicalRedirectLocation(req) {
	const headers = req.headers ?? {};
	const host = hostnameOf(headers['x-forwarded-host'] || headers.host);
	const forwardedProto = firstHeader(headers['x-forwarded-proto'])
		.split(',')[0]
		.trim()
		.toLowerCase();
	const proto = forwardedProto || (req.protocol ?? 'http').toLowerCase();

	const isApex = host === APEX_HOST;
	const isWww = host === WWW_HOST;
	if (!isApex && !isWww) return null;
	if (proto === 'https' && isApex) return null;

	const requestUri = req.originalUrl || req.url || '/';
	const path = requestUri.startsWith('/') ? requestUri : `/${requestUri}`;
	return `${CANONICAL_ORIGIN}${path}`;
}

export function canonicalHostRedirect(req, res, next) {
	const location = canonicalRedirectLocation(req);
	if (!location) {
		next();
		return;
	}

	res.statusCode = 301;
	res.setHeader('Location', location);
	res.setHeader('Content-Type', 'text/plain; charset=utf-8');
	res.setHeader('Cache-Control', 'public, max-age=300');
	res.end(`Redirecting to ${location}`);
}
