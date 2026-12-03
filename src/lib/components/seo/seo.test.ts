import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Seo from './seo.svelte';
import { organizationLd, softwareApplicationLd, websiteLd } from '$lib/seo/schema';

function head(props: ComponentProps<typeof Seo>) {
	return render(Seo, { props }).head;
}

describe('Seo head', () => {
	it('renders indexable homepage metadata and escaped JSON-LD', () => {
		const html = head({
			title: 'BoardBuddy — Simple Kanban Board with draw.io Diagrams | $30 Once',
			description:
				'Browser-based kanban board with built-in draw.io diagrams and an MCP server for Claude Code and Cursor. 3-day free trial, no card. $30 one-time, yours for life.',
			path: '/',
			jsonLd: [{ ...softwareApplicationLd, name: 'BoardBuddy <beta>' }, websiteLd, organizationLd]
		});

		expect(html).toContain(
			'<title>BoardBuddy — Simple Kanban Board with draw.io Diagrams | $30 Once</title>'
		);
		expect(html).toContain('name="description"');
		expect(html).toContain('rel="canonical" href="https://boardbuddy.cloud/"');
		expect(html).toContain('name="robots" content="index, follow, max-image-preview:large"');
		expect(html).toContain('property="og:site_name" content="BoardBuddy"');
		expect(html).toContain('property="og:type" content="website"');
		expect(html).toContain('property="og:url" content="https://boardbuddy.cloud/"');
		expect(html).toContain('property="og:image" content="https://boardbuddy.cloud/og-image.png"');
		expect(html).toContain('property="og:image:width" content="1200"');
		expect(html).toContain('property="og:image:height" content="630"');
		expect(html).toContain(
			'property="og:image:alt" content="BoardBuddy simple kanban board with draw.io diagrams built in"'
		);
		expect(html).toContain('property="og:locale" content="en_US"');
		expect(html).toContain('name="twitter:card" content="summary_large_image"');
		expect(html).toContain('name="twitter:image" content="https://boardbuddy.cloud/og-image.png"');
		expect(html).toContain('type="application/ld+json"');
		expect(html).toContain('\\u003cbeta');
		expect(html).not.toContain('aggregateRating');
		expect(html).not.toContain('"review"');
	});

	it('emits noindex, nofollow for private pages', () => {
		const html = head({
			title: 'Sign in to BoardBuddy',
			description: 'Sign in to your BoardBuddy account.',
			path: '/signin',
			noindex: true
		});

		expect(html).toContain('name="robots" content="noindex, nofollow"');
		expect(html).toContain('rel="canonical" href="https://boardbuddy.cloud/signin"');
	});
});
