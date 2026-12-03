/** Paths that must not be indexed. /signin and /signup are intentionally absent. */
export const NOINDEX_PREFIXES = [
	'/app',
	'/api',
	'/mcp',
	'/paywall',
	'/pwd-reset',
	'/verify-email',
	'/signout'
] as const;

export function isNoindexPath(pathname: string): boolean {
	return NOINDEX_PREFIXES.some(
		(prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
	);
}
