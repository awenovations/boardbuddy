/** Public list prices checked December 3, 2026. Refresh this stamp when the numbers are re-checked. */
export const PRICE_COMPARISON_AS_OF = 'December 3, 2026';

/** Source-character length of the eight `*Definition` objects in `mcp/tools/*.js` on this revision. */
export const MCP_TOOL_DEFINITION_CHARS = 3733;

export const MCP_TOOL_NAMES = [
	'list_columns',
	'list_tasks',
	'create_task',
	'update_task',
	'move_tasks',
	'get_project',
	'delete_task',
	'get_user_profile'
] as const;

export const TRIAL_CTA = 'Start 3-Day Free Trial — No Card Required';

export const HOME_PRICE_FEATURES = [
	'Kanban board with drag & drop',
	'Unlimited tasks and projects',
	'Built-in draw.io diagrams',
	'Works in your browser, nothing to install',
	'Free updates',
	'Works with AI coding assistants via MCP'
] as const;

export const PRICING_FEATURES = [
	'Kanban board with drag & drop',
	'Unlimited tasks and projects',
	'Nested project organization',
	'Built-in draw.io diagrams',
	'Works in your browser, nothing to install',
	'Updates included',
	'Works with AI coding assistants via MCP'
] as const;

export const PAYWALL_FEATURES = [
	'Kanban boards and projects, unlimited',
	'Built-in draw.io diagrams',
	'One-time payment, no subscription, no renewals',
	'Updates included',
	'Works with AI coding assistants via MCP'
] as const;

export type MarketingPath = '/privacy' | '/terms' | '/terms#shutdown' | '/terms#refunds' | '/docs';

export type FaqItem = {
	q: string;
	a: string;
	linkHref?: MarketingPath;
	linkLabel?: string;
};

export const SHARED_FAQS: FaqItem[] = [
	{
		q: 'Why $30 one-time?',
		a: "Because a board shouldn't be a monthly bill. I'd rather sell a small tool once than rent it forever. $30 buys lifetime access to BoardBuddy, including updates to it."
	},
	{
		q: 'What happens after the 3-day trial?',
		a: "Your trial runs for 3 days from sign-up, with no card needed. After that you'll be asked to unlock lifetime access for $30 (paid securely through Stripe) to keep using the app. Your boards stay saved while you decide."
	},
	{
		q: 'How does MCP auth work?',
		a: 'In the app, open Settings → MCP API Keys, name a key and click Generate. Copy it right away; it is shown once. Your AI client sends it as an Authorization: Bearer header to https://boardbuddy.cloud/mcp/sse. The key can read and change your cards, so treat it like a password. Revoke it any time from Settings.'
	},
	{
		q: 'Where is my data stored?',
		a: "Your account and cards are stored in BoardBuddy's database. The Service is hosted on DigitalOcean. Payments are handled by Stripe, so BoardBuddy never sees or stores your card number.",
		linkHref: '/privacy',
		linkLabel: 'Privacy Policy'
	},
	{
		q: 'Is the MCP server lean?',
		a: 'Yes by design: 8 tools, under 1,000 tokens of tool definitions, one endpoint and one Bearer key. Your agent spends its context on your code, not on a giant tool menu.'
	},
	{
		q: 'What if you shut down? Can I get my data out?',
		a: "BoardBuddy's code is public (MIT) at github.com/awenovations/boardbuddy, your account can be deleted at any time, and your agent can read every card over MCP.",
		linkHref: '/terms#shutdown',
		linkLabel: 'Terms'
	},
	{
		q: 'Can my team use it?',
		a: 'BoardBuddy accounts are personal today: each account has its own boards.'
	},
	{
		q: 'Which AI tools work?',
		a: 'Claude Code, Cursor, and Claude Desktop, plus any other client that speaks MCP over SSE with a Bearer header. Setup guides for Claude Code and Claude Desktop are on the docs page.',
		linkHref: '/docs',
		linkLabel: 'Docs'
	}
];

export const REFUND_FAQ: FaqItem = {
	q: 'Is there a refund?',
	a: 'Email ben@knoxes.email if you have a question about a purchase. A voluntary refund window is not stated here.',
	linkHref: '/terms#refunds',
	linkLabel: 'Refunds'
};

export const PRICE_ROWS = [
	{
		tool: 'BoardBuddy',
		price: '$30 once',
		notes: '3-day trial, no card. Single-user accounts'
	},
	{
		tool: 'Tickhatch Pro',
		price: '$10/mo or $96/yr, per workspace (not per seat)',
		notes:
			'3 months monthly = $30. Has a free-forever solo plan (one project); MCP agent access is Pro'
	},
	{
		tool: 'Plane Pro',
		price: '$8/user/mo monthly, $6/user/mo annual',
		notes:
			'draw.io integration is Pro and above (not on Free). Open source; Free plan up to 12 users; self-host option'
	},
	{
		tool: 'Linear Basic / Business',
		price: '$10 / $16 per user/mo, billed yearly',
		notes: 'Free plan exists (unlimited members, 250 issues, 2 teams)'
	},
	{
		tool: 'Self-hosted OSS boards',
		price: '$0 licence + your server',
		notes: 'Docker, upgrades, and backups are yours to run'
	}
] as const;
