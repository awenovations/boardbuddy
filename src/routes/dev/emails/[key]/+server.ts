import { dev } from '$app/environment';
import { error, type RequestHandler } from '@sveltejs/kit';
import { appBaseUrl, lifecyclePhysicalAddress } from '$lib/server/lifecycle/config';
import { EMAILS, isEmailKey } from '$lib/server/lifecycle/emails';
import { renderEmail, withUtm, type EmailKey, type Vars } from '$lib/server/lifecycle/render';
import { signUnsub } from '$lib/server/lifecycle/unsubscribe';

function previewVars(key: EmailKey, url: URL): Vars {
	const fixture = url.searchParams.get('fixture');
	const appUrl = appBaseUrl();
	const def = EMAILS[key];
	return {
		firstName: 'Alex',
		appUrl,
		ctaUrl: withUtm(`${appUrl}${def.ctaPath}`, key),
		docsUrl: withUtm(`${appUrl}/docs`, key),
		unsubscribeUrl: `${appUrl}/email/unsubscribe?token=${encodeURIComponent(signUnsub('alex@example.com'))}`,
		timeLeftPhrase: url.searchParams.get('remaining') === 'few' ? 'a few hours' : 'about 12 hours',
		hasCards: fixture !== 'empty',
		hasDiagram: fixture === 'diagram' || fixture === 'cards',
		physicalAddress: lifecyclePhysicalAddress()
	};
}

/** HTML and plain-text previews. Dev server, or an admin session in production. */
export const GET: RequestHandler = ({ params, url, locals }) => {
	if (!dev && locals.user?.role !== 'admin') {
		error(404, 'Not found');
	}

	if (params.key === 'unsubscribe-link') {
		const token = signUnsub('alex@example.com');
		return new Response(
			JSON.stringify({
				url: `/email/unsubscribe?token=${encodeURIComponent(token)}`
			}),
			{ headers: { 'content-type': 'application/json; charset=utf-8' } }
		);
	}

	const key = params.key ?? '';
	if (!isEmailKey(key)) error(404, 'Unknown email');

	const rendered = renderEmail(EMAILS[key], previewVars(key, url));
	if (url.searchParams.get('format') === 'text') {
		return new Response(rendered.text, {
			headers: { 'content-type': 'text/plain; charset=utf-8' }
		});
	}

	return new Response(rendered.html, {
		headers: { 'content-type': 'text/html; charset=utf-8' }
	});
};
