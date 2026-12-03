import { SITE_ORIGIN } from './site';

/** robots.txt body. /signin and /signup stay allowed so Googlebot can read their noindex tags. */
export function robotsBody(): string {
	return [
		'User-agent: *',
		'Allow: /',
		'',
		'Disallow: /app',
		'Disallow: /api/',
		'Disallow: /mcp/',
		'Disallow: /paywall',
		'Disallow: /pwd-reset',
		'Disallow: /verify-email',
		'Disallow: /signout',
		'Disallow: /relay-oDVs',
		'Disallow: /icons/',
		'',
		`Sitemap: ${SITE_ORIGIN}/sitemap.xml`,
		''
	].join('\n');
}
