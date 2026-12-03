import { robotsBody } from '$lib/seo/robots';

export const prerender = true;

export function GET() {
	return new Response(robotsBody(), {
		headers: {
			'content-type': 'text/plain; charset=utf-8',
			'cache-control': 'public, max-age=3600'
		}
	});
}
