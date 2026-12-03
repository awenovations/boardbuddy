import { describe, expect, it } from 'vitest';
import { csrf } from './csrf';

async function submit(
	path: string,
	contentType: string,
	origin: string | null,
	allowedPaths: string[]
) {
	const headers = new Headers({ 'content-type': contentType });
	if (origin) headers.set('origin', origin);
	const request = new Request(`https://boardbuddy.cloud${path}`, {
		method: 'POST',
		headers,
		body: '{}'
	});
	const handle = csrf(allowedPaths, ['https://boardbuddy.cloud']);
	let resolved = false;
	const response = await handle({
		event: { request, url: new URL(request.url) } as Parameters<typeof handle>[0]['event'],
		resolve: async () => {
			resolved = true;
			return new Response('ok');
		}
	});
	return { status: response.status, resolved, text: await response.text() };
}

describe('csrf allowlist', () => {
	it('lets the Stripe webhook through without a browser origin', async () => {
		const result = await submit('/api/stripe/webhook', 'text/plain', 'https://stripe.com', [
			'/api/stripe/webhook'
		]);
		expect(result.resolved).toBe(true);
		expect(result.status).toBe(200);
	});

	it('still blocks a cross-site form post to other paths', async () => {
		const result = await submit('/api/tasks', 'text/plain', 'https://evil.example', [
			'/api/stripe/webhook'
		]);
		expect(result.resolved).toBe(false);
		expect(result.status).toBe(403);
	});

	it('lets the one-click unsubscribe post through without an Origin header', async () => {
		const result = await submit(
			'/email/unsubscribe?token=abc',
			'application/x-www-form-urlencoded',
			null,
			['/email/unsubscribe']
		);
		expect(result.resolved).toBe(true);
		expect(result.status).toBe(200);
	});

	it('does not treat a JSON post as a form submission', async () => {
		const result = await submit('/api/tasks', 'application/json', 'https://evil.example', []);
		expect(result.resolved).toBe(true);
	});
});
