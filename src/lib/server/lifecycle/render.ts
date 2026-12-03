export const HOUR_MS = 60 * 60 * 1000;

export type EmailKey =
	'trial_welcome_d0' | 'trial_diagrams_d2' | 'trial_ending_h60' | 'paid_welcome' | 'winback_d5';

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
	physicalAddress: string;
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

const TEMPLATE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>{{subject}}</title>
<style>
  body{margin:0;padding:0;background:#f5f5f5;-webkit-text-size-adjust:100%}
  .wrap{max-width:560px;margin:0 auto;padding:24px 16px}
  .card{background:#ffffff;border-radius:8px;padding:28px 24px;font:16px/1.6 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#2b2e33;overflow-wrap:anywhere;word-break:break-word}
  .card p{margin:0 0 16px} .card ul,.card ol{margin:0 0 16px;padding-left:22px} .card li{margin:0 0 6px}
  .card a,.muted a{overflow-wrap:anywhere;word-break:break-word}
  .btn{display:inline-block;background:#244789;color:#ffffff !important;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:6px;min-height:44px;box-sizing:border-box;line-height:20px}
  .inline{color:#244789;text-decoration:underline}
  .muted{font:12px/1.5 -apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#6b7078;padding:16px 8px 0;overflow-wrap:anywhere;word-break:break-word}
  .muted a{color:#6b7078}
  @media (prefers-color-scheme: dark){
    body{background:#121316 !important}
    .card{background:#1c1e22 !important;color:#e6e7ea !important}
    .btn{background:#8aa3d1 !important;color:#10131a !important}
    .inline{color:#8aa3d1 !important}
    .muted,.muted a{color:#9aa0a8 !important}
  }
  @media (max-width:480px){ .card{padding:22px 18px !important} .btn{display:block;text-align:center} }
</style>
</head>
<body>
<div style="display:none;max-height:0;overflow:hidden;opacity:0">{{preheader}}&#8199;&zwnj;&#8199;&zwnj;&#8199;&zwnj;</div>
<div class="wrap">
  <div class="card">
    {{bodyHtml}}
  </div>
  <div class="muted">{{footerHtml}}</div>
</div>
</body>
</html>`;

export function escapeHtml(value: string) {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

/** Short labeled link. The plain-text body keeps the raw URL; HTML does not print it. */
export function inlineLink(href: string, label: string) {
	return `<a class="inline" href="${escapeHtml(href)}">${escapeHtml(label)}</a>`;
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
	const address = `BoardBuddy · ${vars.physicalAddress}`;
	if (def.classification === 'transactional') {
		return `--\n${address}\nYou're getting this because you bought BoardBuddy lifetime access.`;
	}
	return `--\n${address}\nYou're getting this because you started a BoardBuddy trial.\nUnsubscribe from trial emails: ${vars.unsubscribeUrl}`;
}

function footerHtml(def: EmailDef, vars: Vars) {
	const address = `BoardBuddy · ${escapeHtml(vars.physicalAddress)}`;
	if (def.classification === 'transactional') {
		return `${address}<br>You're getting this because you bought BoardBuddy lifetime access.`;
	}
	const href = escapeHtml(vars.unsubscribeUrl);
	return `${address}<br>You're getting this because you started a BoardBuddy trial.<br>Unsubscribe from trial emails: <a href="${href}">unsubscribe</a>`;
}

function blockText(block: Block, def: EmailDef, vars: Vars) {
	if (block.t === 'p' || block.t === 'ps') return block.s;
	if (block.t === 'ul') return block.items.map((item) => `- ${item}`).join('\n');
	if (block.t === 'ol') return block.items.map((item, index) => `${index + 1}. ${item}`).join('\n');
	if (block.t === 'cta') return `${def.ctaLabel}: ${vars.ctaUrl}`;
	return 'Benjamin\nFounder, BoardBuddy';
}

function blockHtml(block: Block, def: EmailDef, vars: Vars) {
	if (block.t === 'p' || block.t === 'ps') return `<p>${block.html ?? escapeHtml(block.s)}</p>`;
	if (block.t === 'ul' || block.t === 'ol') {
		const items = block.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('');
		return `<${block.t}>${items}</${block.t}>`;
	}
	if (block.t === 'cta') {
		return `<p><a class="btn" href="${escapeHtml(vars.ctaUrl)}">${escapeHtml(def.ctaLabel)}</a></p>`;
	}
	return '<p>Benjamin<br>Founder, BoardBuddy</p>';
}

function fill(template: string, values: Record<string, string>) {
	return template.replace(/{{(\w+)}}/g, (match, key: string) =>
		Object.prototype.hasOwnProperty.call(values, key) ? values[key] : match
	);
}

export function renderEmail(def: EmailDef, vars: Vars) {
	const blocks = visibleBlocks(def, vars);
	const text =
		blocks.map((block) => blockText(block, def, vars)).join('\n\n') +
		'\n\n' +
		footerText(def, vars);
	const subject = def.subject(vars);
	const html = fill(TEMPLATE, {
		subject: escapeHtml(subject),
		preheader: escapeHtml(def.preheader),
		bodyHtml: blocks.map((block) => blockHtml(block, def, vars)).join(''),
		footerHtml: footerHtml(def, vars)
	});
	return { subject, text, html };
}
