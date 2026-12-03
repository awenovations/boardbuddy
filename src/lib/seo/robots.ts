import { SITE_ORIGIN } from './site';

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
