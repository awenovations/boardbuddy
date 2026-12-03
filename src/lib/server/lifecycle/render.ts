import {
	emailButtonRow,
	emailCopyRow,
	escapeHtml,
	renderBoardBuddyEmail
} from '$lib/emails/layout';

export { inlineLink } from '$lib/emails/layout';
export { escapeHtml };

export const HOUR_MS = 60 * 60 * 1000;

export type EmailKey =
	| 'trial_welcome_d0'
	| 'trial_diagrams_d2'
	| 'trial_ending_h60'
	| 'paid_welcome'
	| 'winback_d5';

export type BlockWhen = 'hasCards' | 'hasDiagram';

export type Block =
	| { t: 'p'; s: string; html?: string; when?: BlockWhen }
	| { t: 'ul' | 'ol'; items: string[]; when?: BlockWhen }
	| { t: 'cta'; when?: BlockWhen }
	| { t: 'sig'; when?: BlockWhen }
	| { t: 'ps'; s: string; html?: string; when?: BlockWhen };

export interface Vars {
	firstName: string;
	appUrl: string;
	ctaUrl: string;
	docsUrl: string;
	unsubscribeUrl: string;
	timeLeftPhrase: string;
	hasCards: boolean;
	hasDiagram: boolean;
}

export interface EmailDef {
	key: EmailKey;
	classification: 'lifecycle' | 'transactional';
	/** Inclusive start and exclusive end, in ms. Lifecycle keys use age since createdDate. */
	from: number;
	to: number;
	subject: (v: Vars) => string;
	subjectAlt: string;
	preheader: string;
	ctaLabel: string;
	ctaPath: string;
	blocks: (v: Vars) => Block[];
}

/** First token of the display name. Apple private-relay names and blanks become "there". */
export function firstNameFrom(name?: string | null) {
	const trimmed = (name ?? '').trim();
	if (!trimmed || trimmed.startsWith('appleUser-')) return 'there';
	return trimmed.split(/\s+/)[0] || 'there';
}

/** "about 12 hours" while at least 10 hours of the 72h trial remain, otherwise "a few hours". */
export function timeLeftPhrase(createdDate: number, now: number) {
	const remaining = createdDate + 72 * HOUR_MS - now;
	return remaining >= 10 * HOUR_MS ? 'about 12 hours' : 'a few hours';
}

export function withUtm(url: string, emailKey: string) {
	const parsed = new URL(url);
	parsed.searchParams.set('utm_source', 'lifecycle');
	parsed.searchParams.set('utm_medium', 'email');
	parsed.searchParams.set('utm_campaign', emailKey);
	return parsed.toString();
}

function blockVisible(block: Block, vars: Vars) {
	if (!block.when) return true;
	if (block.when === 'hasCards') return vars.hasCards;
	return vars.hasDiagram;
}

export function visibleBlocks(def: EmailDef, vars: Vars) {
	return def.blocks(vars).filter((block) => blockVisible(block, vars));
}

function footerText(def: EmailDef, vars: Vars) {
	const lines = ['BoardBuddy · boardbuddy.cloud', 'support@boardbuddy.cloud'];
	if (def.classification === 'lifecycle') {
		lines.push(`Unsubscribe from trial emails: ${vars.unsubscribeUrl}`);
	}
	return `--\n${lines.join('\n')}`;
}

function footerHtml(def: EmailDef, vars: Vars) {
	const site = escapeHtml(vars.appUrl);
	let html = `BoardBuddy · <a class="inline" href="${site}">boardbuddy.cloud</a><br><a class="inline" href="mailto:support@boardbuddy.cloud">support@boardbuddy.cloud</a>`;
	if (def.classification === 'lifecycle') {
		const href = escapeHtml(vars.unsubscribeUrl);
		html += `<br>Unsubscribe from trial emails: <a class="inline" href="${href}">unsubscribe</a>`;
	}
	return html;
}

function blockText(block: Block, def: EmailDef, vars: Vars) {
	if (block.t === 'p' || block.t === 'ps') return block.s;
	if (block.t === 'ul') return block.items.map((item) => `- ${item}`).join('\n');
	if (block.t === 'ol') return block.items.map((item, index) => `${index + 1}. ${item}`).join('\n');
	if (block.t === 'cta') return `${def.ctaLabel}: ${vars.ctaUrl}`;
	return 'Benjamin\nFounder, BoardBuddy';
}

function blockHtml(block: Block, def: EmailDef, vars: Vars) {
	if (block.t === 'p' || block.t === 'ps') return emailCopyRow(block.html ?? escapeHtml(block.s));
	if (block.t === 'ul' || block.t === 'ol') {
		const items = block.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('');
		return emailCopyRow(`<${block.t} style="margin:0;padding-left:22px;">${items}</${block.t}>`);
	}
	if (block.t === 'cta') return emailButtonRow(vars.ctaUrl, def.ctaLabel);
	return emailCopyRow('Benjamin<br>Founder, BoardBuddy');
}

export function renderEmail(def: EmailDef, vars: Vars) {
	const blocks = visibleBlocks(def, vars);
	const text =
		blocks.map((block) => blockText(block, def, vars)).join('\n\n') +
		'\n\n' +
		footerText(def, vars);
	const subject = def.subject(vars);
	const html = renderBoardBuddyEmail({
		title: subject,
		preheader: def.preheader,
		bodyHtml: blocks.map((block) => blockHtml(block, def, vars)).join(''),
		footerHtml: footerHtml(def, vars)
	});
	return { subject, text, html };
}
