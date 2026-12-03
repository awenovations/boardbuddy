import { SITE_ORIGIN } from './site';

const OG_IMAGE = `${SITE_ORIGIN}/og-image.png`;

/**
 * Public product facts already shipped in the app, pricing page, and MCP docs.
 * Do not add aggregateRating or review until real, verifiable reviews exist.
 */
export const softwareApplicationLd: Record<string, unknown> = {
	'@context': 'https://schema.org',
	'@type': 'SoftwareApplication',
	'@id': `${SITE_ORIGIN}/#software`,
	name: 'BoardBuddy',
	url: `${SITE_ORIGIN}/`,
	applicationCategory: 'BusinessApplication',
	operatingSystem: 'Web (any modern browser)',
	image: OG_IMAGE,
	screenshot: OG_IMAGE,
	featureList: [
		'Browser kanban board',
		'Unlimited tasks and nested projects',
		'Built-in draw.io diagram editor',
		'Built-in MCP server at /mcp/sse (Bearer API key) with 8 tools: list_columns, list_tasks, create_task, update_task, move_tasks, delete_task, get_project, get_user_profile',
		'3-day free trial, no credit card',
		'$30 one-time lifetime access'
	],
	offers: {
		'@type': 'Offer',
		name: 'BoardBuddy Lifetime Access',
		price: '30.00',
		priceCurrency: 'USD',
		availability: 'https://schema.org/InStock',
		url: `${SITE_ORIGIN}/pricing`
	}
};

export const organizationLd: Record<string, unknown> = {
	'@context': 'https://schema.org',
	'@type': 'Organization',
	'@id': `${SITE_ORIGIN}/#org`,
	name: 'BoardBuddy',
	logo: `${SITE_ORIGIN}/favicon-192.png`,
	email: 'ben@knoxes.email',
	founder: {
		'@type': 'Person',
		name: 'Benjamin Knox',
		url: 'https://knox.pro'
	},
	sameAs: ['https://github.com/awenovations/boardbuddy']
};

export const websiteLd: Record<string, unknown> = {
	'@context': 'https://schema.org',
	'@type': 'WebSite',
	'@id': `${SITE_ORIGIN}/#website`,
	name: 'BoardBuddy',
	url: `${SITE_ORIGIN}/`
};
