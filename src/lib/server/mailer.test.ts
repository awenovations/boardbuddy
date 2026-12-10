import { describe, expect, it, vi } from 'vitest';
import { resetEmailTemplate } from '$lib/emails/reset-email-template';
import { verifyEmailTemplate } from '$lib/emails/verify-email-template';
import { SENDERS, buildMailgunMessage, sendMail, type MailClient } from './mailer';

function client(create: MailClient['messages']['create']): MailClient {
	return { messages: { create } };
}

describe('sendMail', () => {
	it('dry-run logs and does not call Mailgun', async () => {
		const create = vi.fn();
		const result = await sendMail(
			{
				from: 'BoardBuddy <verify@m.boardbuddy.cloud>',
				to: 'ada@example.com',
				subject: 'Confirm your email for BoardBuddy',
				text: 'hello',
				html: '<p>hello</p>',
				dryRun: true
			},
			client(create)
		);
		expect(result).toEqual({ id: 'dry-run' });
		expect(create).not.toHaveBeenCalled();
	});

	it('returns the Mailgun id and turns tracking off', async () => {
		const create = vi.fn(async () => ({ id: '<abc@m.boardbuddy.cloud>' }));
		const result = await sendMail(
			{
				from: SENDERS.verify,
				to: 'ada@example.com',
				replyTo: 'company@boardbuddy.cloud',
				subject: 'Hello',
				text: 'text',
				html: '<p>text</p>',
				headers: { 'List-Unsubscribe': '<https://boardbuddy.cloud/email/unsubscribe?token=abc>' },
				tags: ['lifecycle-v1', 'lifecycle', 'trial_welcome_d0'],
				vars: { userId: 'user-1', emailKey: 'trial_welcome_d0' }
			},
			client(create)
		);
		expect(result.id).toBe('<abc@m.boardbuddy.cloud>');
		const message = buildMailgunMessage({
			from: SENDERS.verify,
			to: 'ada@example.com',
			replyTo: 'company@boardbuddy.cloud',
			subject: 'Hello',
			text: 'text',
			html: '<p>text</p>',
			headers: { 'List-Unsubscribe': '<https://boardbuddy.cloud/email/unsubscribe?token=abc>' },
			tags: ['lifecycle-v1', 'lifecycle', 'trial_welcome_d0'],
			vars: { userId: 'user-1', emailKey: 'trial_welcome_d0' }
		});
		expect(create).toHaveBeenCalledWith('m.boardbuddy.cloud', message);
		expect(message['o:tracking']).toBe('no');
		expect(message['o:tracking-opens']).toBe('no');
		expect(message['o:tracking-clicks']).toBe('no');
		expect(message['h:Reply-To']).toBe('company@boardbuddy.cloud');
		expect(message['h:List-Unsubscribe']).toContain('unsubscribe');
		expect(message['o:tag']).toEqual(['lifecycle-v1', 'lifecycle', 'trial_welcome_d0']);
		expect(message['v:emailKey']).toBe('trial_welcome_d0');
	});

	it('propagates Mailgun errors and a missing message id', async () => {
		await expect(
			sendMail(
				{
					from: SENDERS.reset,
					to: 'ada@example.com',
					subject: 'Reset',
					text: 'text',
					html: '<p>text</p>'
				},
				client(async () => {
					throw new Error('mailgun down');
				})
			)
		).rejects.toThrow('mailgun down');

		await expect(
			sendMail(
				{
					from: SENDERS.reset,
					to: 'ada@example.com',
					subject: 'Reset',
					text: 'text',
					html: '<p>text</p>'
				},
				client(async () => ({}))
			)
		).rejects.toThrow(/message id/);
	});

	it('uses the BoardBuddy sender name on verify and reset', () => {
		expect(SENDERS.verify).toBe('BoardBuddy <verify@m.boardbuddy.cloud>');
		expect(SENDERS.reset).toBe('BoardBuddy Support <reset@m.boardbuddy.cloud>');
		expect(SENDERS.verify).not.toContain('Board Buddy');
		expect(verifyEmailTemplate).toContain('BoardBuddy');
		expect(verifyEmailTemplate).not.toContain('Board Buddy');
		expect(resetEmailTemplate).toContain('BoardBuddy');
		expect(resetEmailTemplate).not.toContain('Board Buddy');
	});
});
