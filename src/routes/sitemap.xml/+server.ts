import { sitemapBody } from '$lib/seo/sitemap';

export const prerender = true;

export function GET() {
	return new Response(sitemapBody(), {
		headers: {
			'content-type': 'application/xml; charset=utf-8',
			'cache-control': 'public, max-age=3600'
		}
	});
}
