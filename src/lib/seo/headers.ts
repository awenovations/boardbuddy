const NOINDEX_PREFIXES = [
	'/app',
	'/api',
	'/mcp',
	'/paywall',
	'/pwd-reset',
	'/verify-email',
	'/signout'
];

export function isNoindexPath(pathname: string): boolean {
	return NOINDEX_PREFIXES.some(
		(prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
	);
}
