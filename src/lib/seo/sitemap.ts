import { SITE_ORIGIN } from './site';

/**
 * Public indexable URLs.
 * /privacy and /terms are landing with the concurrent marketing-copy work; add them here
 * once those routes exist. /kanban-mcp-server belongs here only after that page ships.
 */
export const SITEMAP_PATHS = ['/', '/pricing', '/docs'] as const;

export function sitemapBody(): string {
	const urls = SITEMAP_PATHS.map((path) => {
		const loc = path === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${path}`;
		return `  <url>\n    <loc>${loc}</loc>\n  </url>`;
	}).join('\n');

	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
		urls,
		'</urlset>',
		''
	].join('\n');
}
