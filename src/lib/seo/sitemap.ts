import { SITE_ORIGIN } from './site';

const SITEMAP_PATHS = ['/', '/pricing', '/docs'];

export function sitemapBody(): string {
	const urls = SITEMAP_PATHS.map((path) => {
		const loc = path === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${path}`;
		return `  <url>\n    <loc>${loc}</loc>\n  </url>`;
	}).join('\n');

	return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}
