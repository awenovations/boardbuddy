import { env } from '$env/dynamic/private';
import mongoDbClient from '$lib/db/mongo';
import { readMailgunWebhook, type MailgunWebhookBody } from '$lib/server/lifecycle/webhook';
import type { RequestHandler } from './$types';

// Mailgun permanent_fail and complained events. Signature is HMAC-SHA256 of timestamp + token.
export const POST: RequestHandler = async ({ request }) => {
	const signingKey = env.MAILGUN_WEBHOOK_SIGNING_KEY || process.env.MAILGUN_WEBHOOK_SIGNING_KEY;
	if (!signingKey) {
		console.error('MAILGUN_WEBHOOK_SIGNING_KEY is not configured');
		return new Response('Webhook not configured', { status: 500 });
	}

	let body: MailgunWebhookBody;
	try {
		body = (await request.json()) as MailgunWebhookBody;
	} catch {
		return new Response('Invalid JSON', { status: 400 });
	}

	const result = readMailgunWebhook(body, signingKey);
	if (!result.ok) return new Response(result.error, { status: result.status });

	if (!result.ignored) {
		await (
			await mongoDbClient
		)
			.db()
			.collection('email_suppressions')
			.updateOne(
				{ _id: result.recipient } as never,
				{
					$set: { scope: 'all', reason: result.reason, updatedAt: new Date() },
					$setOnInsert: { createdAt: new Date(), source: 'mailgun' }
				},
				{ upsert: true }
			);
	}

	return new Response(JSON.stringify({ ok: true }), {
		status: 200,
		headers: { 'Content-Type': 'application/json' }
	});
};
