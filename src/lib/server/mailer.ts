import FormData from 'form-data';
import Mailgun from 'mailgun.js';
import { env } from '$env/dynamic/private';

export const MAILGUN_DOMAIN = 'm.boardbuddy.cloud';

export const SENDERS = {
	verify: 'BoardBuddy <verify@m.boardbuddy.cloud>',
	reset: 'BoardBuddy Support <reset@m.boardbuddy.cloud>'
};

export interface SendMailInput {
	from: string;
	to: string | string[];
	subject: string;
	text: string;
	html: string;
	replyTo?: string;
	headers?: Record<string, string>;
	tags?: string[];
	vars?: Record<string, string>;
	/** Log and return without calling Mailgun. Transactional mail leaves this unset. */
	dryRun?: boolean;
}

export interface MailClient {
	messages: {
		create(domain: string, data: Record<string, unknown>): Promise<{ id?: string }>;
	};
}

let cached: MailClient | null = null;

export function getMailClient(): MailClient {
	if (!cached) {
		const mailgun = new Mailgun(FormData);
		cached = mailgun.client({ username: 'api', key: env.MAILGUN_API_KEY }) as MailClient;
	}
	return cached;
}

/** Visible for tests. Tracking stays off so links are the ones we wrote. */
export function buildMailgunMessage(input: SendMailInput): Record<string, unknown> {
	const data: Record<string, unknown> = {
		from: input.from,
		to: Array.isArray(input.to) ? input.to : [input.to],
		subject: input.subject,
		text: input.text,
		html: input.html,
		'o:tracking': 'no',
		'o:tracking-opens': 'no',
		'o:tracking-clicks': 'no'
	};

	if (input.replyTo) data['h:Reply-To'] = input.replyTo;

	for (const [key, value] of Object.entries(input.headers ?? {})) {
		data[`h:${key}`] = value;
	}

	if (input.tags?.length) data['o:tag'] = input.tags;

	for (const [key, value] of Object.entries(input.vars ?? {})) {
		data[`v:${key}`] = value;
	}

	return data;
}

/**
 * Sends one message. Errors propagate to the caller (verify/reset still catch them).
 * A dry-run returns before the client is constructed, so a missing API key cannot throw.
 */
export async function sendMail(input: SendMailInput, client?: MailClient): Promise<{ id: string }> {
	const recipient = Array.isArray(input.to) ? input.to.join(',') : input.to;

	if (input.dryRun) {
		console.info(`[mailer][dry-run] would send "${input.subject}" to ${recipient}`);
		return { id: 'dry-run' };
	}

	const created = await (client ?? getMailClient()).messages.create(
		MAILGUN_DOMAIN,
		buildMailgunMessage(input)
	);

	if (!created?.id) {
		throw new Error('Mailgun did not return a message id');
	}

	return { id: created.id };
}
