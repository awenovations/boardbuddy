import { escapeHtml, inlineLink } from '$lib/emails/layout';

const H = 3600e3;

export type EmailKey =
	'trial_welcome_d0' | 'trial_diagrams_d2' | 'trial_ending_h60' | 'paid_welcome' | 'winback_d5';

type When = 'hasCards' | 'hasDiagram';
export type Block =
	| { t: 'p' | 'ps'; s: string; html?: string; when?: When }
	| { t: 'ul' | 'ol'; items: string[]; when?: When }
	| { t: 'cta' | 'sig'; when?: When };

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
	from: number;
	to: number;
	subject: (v: Vars) => string;
	subjectAlt: string;
	preheader: string;
	ctaLabel: string;
	ctaPath: string;
	blocks: (v: Vars) => Block[];
}

export const EMAILS: Record<EmailKey, EmailDef> = {
	trial_welcome_d0: {
		key: 'trial_welcome_d0',
		classification: 'lifecycle',
		from: 0,
		to: 24 * H,
		subject: () => 'Your BoardBuddy trial has started',
		subjectAlt: 'Make your first board in 60 seconds',
		preheader: "One project, one card. That's all it takes to see if it fits.",
		ctaLabel: 'Create your first project',
		ctaPath: '/app',
		blocks: (v) => [
			{ t: 'p', s: `Hi ${v.firstName},` },
			{
				t: 'p',
				s: "I'm Benjamin, the one person behind BoardBuddy. Thanks for giving it a try."
			},
			{
				t: 'p',
				s: "You've got 3 days with everything unlocked, and no credit card is needed. The quickest way to find out if it fits how you work:"
			},
			{
				t: 'ol',
				items: [
					"Create a project and name it after what you're working on right now.",
					'Add one card to To Do, then drag it across the board.'
				]
			},
			{
				t: 'p',
				s: "That's about 60 seconds. BoardBuddy is deliberately simple: Backlog, To Do, In Progress, Done, drag and drop, nothing to configure."
			},
			{ t: 'cta' },
			{ t: 'p', s: 'If anything is confusing or missing, just reply. It comes straight to me.' },
			{ t: 'sig' }
		]
	},
	trial_diagrams_d2: {
		key: 'trial_diagrams_d2',
		classification: 'lifecycle',
		from: 36 * H,
		to: 54 * H,
		subject: () => 'Draw the diagram right inside the card',
		subjectAlt: 'Flowcharts next to your tasks (draw.io is built in)',
		preheader: 'draw.io lives inside every card. No extra tool, no export.',
		ctaLabel: 'Add a diagram to a card',
		ctaPath: '/app',
		blocks: (v) => [
			{ t: 'p', s: `Hi ${v.firstName},` },
			{ t: 'p', s: 'One thing people often miss: BoardBuddy has draw.io built in.' },
			{
				t: 'p',
				s: 'Open any card, click the diagram button in the description editor, and the full draw.io editor opens right there. Sketch a flowchart, a system diagram or a quick layout, save it, and it stays on the card next to the task it belongs to. Click it again whenever you want to edit.'
			},
			{ t: 'p', s: "It's handy for:" },
			{
				t: 'ul',
				items: [
					'the "how does this actually flow?" diagram on a feature card',
					'a quick system sketch on a bug',
					'a rough layout before you build something'
				]
			},
			{
				t: 'p',
				s: `Try it on one card. It takes about two minutes: ${v.ctaUrl}`,
				html: escapeHtml('Try it on one card. It takes about two minutes.')
			},
			{ t: 'cta' },
			{
				t: 'p',
				s: "Your 3-day trial is more than halfway through. If you're building something interesting, I'd love to hear about it. Just reply."
			},
			{ t: 'sig' }
		]
	},
	trial_ending_h60: {
		key: 'trial_ending_h60',
		classification: 'lifecycle',
		from: 60 * H,
		to: 70 * H,
		subject: (v) => `Your BoardBuddy trial ends in ${v.timeLeftPhrase}`,
		subjectAlt: 'Keep your boards: $30 once, no subscription',
		preheader: "Nothing is charged automatically. Here's what happens next.",
		ctaLabel: 'Get lifetime access, $30 once',
		ctaPath: '/paywall/pay',
		blocks: (v) => [
			{ t: 'p', s: `Hi ${v.firstName},` },
			{
				t: 'p',
				s: `A quick heads-up: your 3-day BoardBuddy trial ends in ${v.timeLeftPhrase}.`
			},
			{
				t: 'p',
				s: "If it's been useful, you can keep it for $30, paid once. That's lifetime access to the kanban board and the built-in draw.io diagrams. No subscription, no renewal, no per-seat pricing."
			},
			{ t: 'p', s: 'What happens next, plainly:' },
			{
				t: 'ul',
				items: [
					'Nothing is charged automatically. You never entered a card.',
					"If you don't upgrade, the trial ends and the app stays locked until you do.",
					"If you do, you pay once through Stripe and you're set for good."
				]
			},
			{
				t: 'ul',
				when: 'hasCards',
				items: ["The boards and diagrams you've made stay saved."]
			},
			{ t: 'cta' },
			{ t: 'p', s: "Not for you? No problem. I'd still love to know why. Just reply." },
			{ t: 'sig' }
		]
	},
	paid_welcome: {
		key: 'paid_welcome',
		classification: 'transactional',
		from: 0,
		to: 48 * H,
		subject: () => "You're unlocked for life. Thank you",
		subjectAlt: 'BoardBuddy lifetime access is active',
		preheader: 'Stripe has emailed your receipt separately. Two quick tips inside.',
		ctaLabel: 'Open BoardBuddy',
		ctaPath: '/app',
		blocks: (v) => [
			{ t: 'p', s: `Hi ${v.firstName},` },
			{
				t: 'p',
				s: 'Thank you, genuinely. BoardBuddy is a one-person project, and every lifetime purchase helps me keep improving it.'
			},
			{
				t: 'p',
				s: "Your lifetime access is active right now. There's no subscription, no renewal and nothing else to set up. Stripe has emailed your payment receipt separately (check spam if you don't see it, or reply and I'll sort it out)."
			},
			{ t: 'cta' },
			{ t: 'p', s: 'Two quick tips:' },
			{
				t: 'ol',
				items: [
					'Put a diagram on a card. Open any card, click the diagram button in the description editor, draw in the built-in draw.io editor and save. It stays right next to the task.',
					'Use projects to keep each piece of work on its own board, with its cards nested underneath.'
				]
			},
			{
				t: 'p',
				s: 'If anything breaks or feels off, reply to this email. It comes straight to me.'
			},
			{ t: 'sig' },
			{
				t: 'ps',
				s: `P.S. Totally optional: if you use a coding assistant such as Claude or Cursor, BoardBuddy has an MCP server so it can read and update your board. Setup instructions are at ${v.docsUrl}. Ignore this if it's not your thing.`,
				html: `${escapeHtml('P.S. Totally optional: if you use a coding assistant such as Claude or Cursor, BoardBuddy has an MCP server so it can read and update your board. Setup instructions are at ')}${inlineLink(v.docsUrl, 'boardbuddy.cloud/docs')}${escapeHtml(". Ignore this if it's not your thing.")}`
			}
		]
	},
	winback_d5: {
		key: 'winback_d5',
		classification: 'lifecycle',
		from: 120 * H,
		to: 168 * H,
		subject: () => 'Your BoardBuddy boards are still here',
		subjectAlt: 'What was missing in BoardBuddy?',
		preheader: "No pressure. One question, and then I'll leave you alone.",
		ctaLabel: 'Unlock lifetime access, $30 once',
		ctaPath: '/paywall/pay',
		blocks: (v) => [
			{ t: 'p', s: `Hi ${v.firstName},` },
			{
				t: 'p',
				s: 'Your BoardBuddy trial ended a couple of days ago, so I wanted to check in once, and only once.'
			},
			{
				t: 'p',
				when: 'hasCards',
				s: 'The boards and diagrams you made are still saved.'
			},
			{
				t: 'p',
				s: `If you'd like to pick up where you left off, lifetime access is $30, paid once. No subscription, no recurring charge: ${v.ctaUrl}`,
				html: escapeHtml(
					"If you'd like to pick up where you left off, lifetime access is $30, paid once. No subscription, no recurring charge."
				)
			},
			{ t: 'cta' },
			{
				t: 'p',
				s: "And if BoardBuddy wasn't the right fit, I'd really value one line on why. What was missing? Just hit reply. I read every response and it directly shapes what I build next."
			},
			{ t: 'p', s: "This is the last email I'll send you about the trial." },
			{ t: 'sig' }
		]
	}
};

export const EMAIL_KEYS = Object.keys(EMAILS) as EmailKey[];

const LIFECYCLE_ORDER: EmailKey[] = [
	'trial_welcome_d0',
	'trial_diagrams_d2',
	'trial_ending_h60',
	'winback_d5'
];

export function isEmailKey(value: string): value is EmailKey {
	return Object.prototype.hasOwnProperty.call(EMAILS, value);
}

/** At most one lifecycle key is due. Windows are disjoint, so a late cron never sends a missed one. */
export function dueKey(ageMs: number): EmailKey | null {
	if (!Number.isFinite(ageMs) || ageMs < 0) return null;
	for (const key of LIFECYCLE_ORDER) {
		const def = EMAILS[key];
		if (ageMs >= def.from && ageMs < def.to) return key;
	}
	return null;
}
