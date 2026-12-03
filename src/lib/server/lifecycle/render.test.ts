import { describe, expect, it } from 'vitest';
import { EMAILS } from './emails';
import {
	HOUR_MS,
	firstNameFrom,
	renderEmail,
	timeLeftPhrase,
	type EmailDef,
	type Vars
} from './render';

const baseVars = (overrides: Partial<Vars> = {}): Vars => ({
	firstName: 'Ada',
	appUrl: 'https://boardbuddy.cloud',
	ctaUrl:
		'https://boardbuddy.cloud/app?utm_source=lifecycle&utm_medium=email&utm_campaign=trial_welcome_d0',
	docsUrl:
		'https://boardbuddy.cloud/docs?utm_source=lifecycle&utm_medium=email&utm_campaign=paid_welcome',
	unsubscribeUrl: 'https://boardbuddy.cloud/email/unsubscribe?token=abc.def',
	timeLeftPhrase: 'about 12 hours',
	hasCards: true,
	hasDiagram: false,
	...overrides
});

function urlsIn(value: string) {
	return value.match(/https:\/\/[^\s<>"]+/g) ?? [];
}

describe('names and time left', () => {
	it('falls back for a blank name and an Apple private-relay name', () => {
		expect(firstNameFrom('Ada Lovelace')).toBe('Ada');
		expect(firstNameFrom('  ')).toBe('there');
		expect(firstNameFrom(null)).toBe('there');
		expect(firstNameFrom('appleUser-6f0c9c4e-1')).toBe('there');
	});

	it('says about 12 hours until fewer than 10 hours remain', () => {
		const created = 0;
		expect(timeLeftPhrase(created, 62 * HOUR_MS)).toBe('about 12 hours');
		expect(timeLeftPhrase(created, 62 * HOUR_MS + 1)).toBe('a few hours');
	});
});

describe('renderEmail', () => {
	it('keeps text and HTML in parity and does not mangle dollar signs', () => {
		const tricky: EmailDef = {
			...EMAILS.trial_ending_h60,
			blocks: () => [
				{ t: 'p', s: "Keep it for $30, or the literal $& and $' sequences." },
				{ t: 'p', s: 'A <script>alert("x")</script> & name' },
				{ t: 'cta' }
			]
		};
		const rendered = renderEmail(tricky, baseVars());
		expect(rendered.text).toContain('$30');
		expect(rendered.text).toContain('$&');
		expect(rendered.html).toContain('$30');
		expect(rendered.html).toContain('$&');
		expect(rendered.html).toContain('&lt;script&gt;');
		expect(rendered.html).not.toContain('<script>');
		expect(rendered.subject).toContain('about 12 hours');

		const html = rendered.html.replace(/&amp;/g, '&');
		for (const url of urlsIn(rendered.text)) {
			expect(html).toContain(url);
		}
	});

	it('shows the saved-boards line only when the person has cards', () => {
		const withCards = renderEmail(EMAILS.trial_ending_h60, baseVars({ hasCards: true }));
		const empty = renderEmail(EMAILS.trial_ending_h60, baseVars({ hasCards: false }));
		expect(withCards.text).toContain("The boards and diagrams you've made stay saved.");
		expect(withCards.html).toContain('The boards and diagrams you');
		expect(empty.text).not.toContain('stay saved');
		expect(empty.html).not.toContain('stay saved');

		const winback = renderEmail(EMAILS.winback_d5, baseVars({ hasCards: false }));
		expect(winback.text).not.toContain('still saved');
		expect(renderEmail(EMAILS.winback_d5, baseVars()).text).toContain('still saved');
	});

	it('includes a hasDiagram block only when a diagram exists', () => {
		const def: EmailDef = {
			...EMAILS.trial_diagrams_d2,
			blocks: () => [
				{ t: 'p', s: 'Hello' },
				{ t: 'p', s: 'You already drew one.', when: 'hasDiagram' }
			]
		};
		expect(renderEmail(def, baseVars({ hasDiagram: false })).text).not.toContain('already drew');
		expect(renderEmail(def, baseVars({ hasDiagram: true })).text).toContain('already drew');
	});

	it('uses a footer with the site, support address, and unsubscribe on lifecycle mail only', () => {
		const lifecycle = renderEmail(EMAILS.trial_welcome_d0, baseVars());
		expect(lifecycle.text).toContain('BoardBuddy · boardbuddy.cloud');
		expect(lifecycle.text).toContain('support@boardbuddy.cloud');
		expect(lifecycle.text).toContain('Unsubscribe from trial emails:');
		expect(lifecycle.text).not.toMatch(/physical|mailing|P\.O\.|VERIFY/i);
		expect(lifecycle.html).toContain('>boardbuddy.cloud</a>');
		expect(lifecycle.html).toContain('mailto:support@boardbuddy.cloud');
		expect(lifecycle.html).toContain(
			'href="https://boardbuddy.cloud/email/unsubscribe?token=abc.def"'
		);

		const paid = renderEmail(EMAILS.paid_welcome, baseVars());
		expect(paid.text).toContain('BoardBuddy · boardbuddy.cloud');
		expect(paid.text).toContain('support@boardbuddy.cloud');
		expect(paid.text).not.toContain('Unsubscribe');
		expect(paid.text).not.toMatch(/physical|mailing|VERIFY/i);
		expect(paid.html).not.toContain('List-Unsubscribe');
		expect(paid.text).not.toMatch(/\$\d/);
	});

	it('keeps the branding guardrail and mentions MCP only in the paid welcome P.S.', () => {
		const forbidden = [/AI-powered/i, /project management for AI/i, /AI-first/i, /\bfor AI\b/];
		for (const def of Object.values(EMAILS)) {
			const rendered = renderEmail(def, baseVars());
			const blob = `${rendered.subject}\n${rendered.text}\n${rendered.html}\n${def.subjectAlt}`;
			for (const pattern of forbidden) {
				expect(blob).not.toMatch(pattern);
			}
			if (def.key === 'paid_welcome') {
				expect(rendered.text).toContain('MCP');
				expect(rendered.text).toContain('Totally optional');
				expect(rendered.text).toContain('/docs');
			} else {
				expect(blob).not.toMatch(/\bMCP\b/);
				expect(blob).not.toMatch(/Claude|Cursor/);
			}
		}
	});

	it('keeps raw tracking URLs in the plain text and out of the HTML card', () => {
		const diagramVars = baseVars();
		const winbackVars = baseVars({
			ctaUrl:
				'https://boardbuddy.cloud/paywall/pay?utm_source=lifecycle&utm_medium=email&utm_campaign=winback_d5'
		});
		const paidVars = baseVars({
			ctaUrl:
				'https://boardbuddy.cloud/app?utm_source=lifecycle&utm_medium=email&utm_campaign=paid_welcome',
			docsUrl:
				'https://boardbuddy.cloud/docs?utm_source=lifecycle&utm_medium=email&utm_campaign=paid_welcome'
		});
		const diagrams = renderEmail(EMAILS.trial_diagrams_d2, diagramVars);
		const winback = renderEmail(EMAILS.winback_d5, winbackVars);
		const paid = renderEmail(EMAILS.paid_welcome, paidVars);

		expect(diagrams.text).toContain(diagramVars.ctaUrl);
		expect(winback.text).toContain(winbackVars.ctaUrl);
		expect(paid.text).toContain(paidVars.docsUrl);

		for (const rendered of [
			diagrams,
			winback,
			paid,
			renderEmail(EMAILS.trial_welcome_d0, baseVars()),
			renderEmail(EMAILS.trial_ending_h60, baseVars())
		]) {
			const visible = rendered.html.replace(/href="[^"]*"/g, '');
			expect(visible).not.toMatch(/https:\/\//);
			expect(rendered.html).toContain('background:#474a50');
			expect(rendered.html).toContain('#5E78A8');
			expect(rendered.html).toContain('Simplify Your Workflow');
			expect(rendered.html).toContain('overflow-wrap:anywhere');
			expect(rendered.html).toContain('word-break:break-word');
		}

		expect(diagrams.html).toContain('Try it on one card. It takes about two minutes.');
		expect(diagrams.html).not.toContain('two minutes: https');
		expect(winback.html).toContain('No subscription, no recurring charge.');
		expect(winback.html).not.toContain('recurring charge: https');
		expect(paid.html).toContain(
			'<a class="inline" href="https://boardbuddy.cloud/docs?utm_source=lifecycle&amp;utm_medium=email&amp;utm_campaign=paid_welcome">boardbuddy.cloud/docs</a>'
		);
		expect(paid.html).toContain('color:#005da8');
		expect(paid.html).toContain('color:#8aa3d1');
	});

	it('greets Apple users as there', () => {
		const rendered = renderEmail(EMAILS.trial_welcome_d0, baseVars({ firstName: 'there' }));
		expect(rendered.text.startsWith('Hi there,')).toBe(true);
		expect(rendered.html).toContain('Hi there,');
	});
});
