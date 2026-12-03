import { JSDOM } from 'jsdom';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Page from './+page.svelte';

const CANONICAL = 'https://boardbuddy.cloud/kanban-mcp-server';

function renderPage() {
	const context = new Map();
	context.set('__request__', {
		page: {
			url: new URL(CANONICAL),
			params: {},
			route: { id: '/kanban-mcp-server' },
			status: 200,
			error: null,
			data: { user: null },
			state: {},
			form: null
		}
	});

	return render(Page, { context });
}

function jsonLdBlocks(head: string) {
	const dom = new JSDOM(`<!doctype html><html><head>${head}</head><body></body></html>`);
	return [...dom.window.document.querySelectorAll('script[type="application/ld+json"]')].map(
		(node) => JSON.parse(node.textContent ?? '')
	);
}

describe('/kanban-mcp-server SSR', () => {
	it('renders title, canonical, robots, and social tags', () => {
		const { head } = renderPage();

		expect(head).toContain(
			'<title>Kanban MCP Server for Claude Code &amp; Cursor | BoardBuddy</title>'
		);
		expect(head).toContain(
			'content="A hosted kanban board with a built-in MCP server. Let Claude Code or Cursor create, move and update tasks. $30 one-time, 3-day free trial, no card."'
		);
		expect(head).toContain(`<link rel="canonical" href="${CANONICAL}"/>`);
		expect(head).toContain('name="robots" content="index, follow"');
		expect(head).toContain(
			'property="og:title" content="Kanban MCP Server for Claude Code &amp; Cursor"'
		);
		expect(head).toContain(
			'property="og:description" content="Give your AI coding agent a real task board. Hosted MCP server, drag-and-drop kanban, built-in draw.io diagrams. $30 once."'
		);
		expect(head).toContain(`property="og:url" content="${CANONICAL}"`);
		expect(head).toContain('name="twitter:card" content="summary_large_image"');
	});

	it('embeds valid SoftwareApplication and FAQPage JSON-LD with < escaped', () => {
		const { head } = renderPage();

		expect(head).toContain('\\u003c');
		expect(head).not.toContain('Bearer <key>');

		const blocks = jsonLdBlocks(head);
		const software = blocks.find((block) => block['@type'] === 'SoftwareApplication');
		const faq = blocks.find((block) => block['@type'] === 'FAQPage');

		expect(software).toMatchObject({
			name: 'BoardBuddy',
			applicationCategory: 'BusinessApplication',
			offers: { price: '30.00', priceCurrency: 'USD' }
		});
		expect(String(software.featureList)).toContain('list_columns');
		expect(faq.mainEntity).toHaveLength(9);
		expect(faq.mainEntity.map((item: { name: string }) => item.name)).toContain(
			'What is an MCP server for kanban?'
		);
		expect(faq.mainEntity.map((item: { name: string }) => item.name)).toContain(
			'How much does BoardBuddy cost?'
		);
		const auth = faq.mainEntity.find(
			(item: { name: string }) => item.name === 'How does authentication work?'
		);
		expect(auth.acceptedAnswer.text).toContain('Bearer <key>');
		expect(auth.acceptedAnswer.text).toContain('revoke a key in Settings');
	});

	it('renders the landing headings, eight tools, and a Claude Code snippet with type sse', () => {
		const { body } = renderPage();
		const dom = new JSDOM(`<!doctype html><html><body>${body}</body></html>`);
		const document = dom.window.document;
		const headings = [...document.querySelectorAll('h1, h2, h3')].map((node) => node.textContent);

		expect(headings).toContain('A kanban board your AI coding agent can actually use');
		expect(headings).toContain('Why your agent needs a board outside the chat');
		expect(headings).toContain('The problem with to-do lists in prompts');
		expect(headings).toContain('What changes with a hosted MCP board');
		expect(headings).toContain('Connect in under two minutes');
		expect(headings).toContain('Claude Code');
		expect(headings).toContain('Cursor');
		expect(headings).toContain('Claude Desktop');
		expect(headings).toContain('The 8 tools your agent gets');
		expect(headings).toContain('A real workflow: plan, build, hand off');
		expect(headings).toContain('More than a task list: boards, projects and diagrams');
		expect(headings).toContain('How BoardBuddy compares for agent task tracking');
		expect(headings).toContain('Pricing: pay once');
		expect(headings).toContain('Frequently asked questions');
		expect(headings).toContain("Give your agent a board it can't lose");

		for (const tool of [
			'list_columns',
			'list_tasks',
			'create_task',
			'update_task',
			'move_tasks',
			'delete_task',
			'get_project',
			'get_user_profile'
		]) {
			expect(body).toContain(tool);
		}

		expect(body).toContain(
			'A simple browser kanban board with built-in draw.io diagrams. $30 once. MCP is built in.'
		);
		expect(body).toContain('media="(prefers-color-scheme: dark)"');
		expect(body).toContain('role="tablist"');
		expect(body).toContain('href="/privacy"');
		expect(body).toContain('href="/terms"');
		expect(body).toContain('"type": "sse"');
		expect(body).toContain('https://boardbuddy.cloud/mcp/sse');
		expect(body).toContain('Authorization:Bearer YOUR_API_KEY_HERE');
		expect(body).toContain('claude mcp add --transport sse');
		expect(document.querySelector('a[href="/signup"]')).not.toBeNull();
		expect(document.querySelector('a[href="/pricing"]')).not.toBeNull();
		expect(document.querySelectorAll('button.copy-btn').length).toBeGreaterThan(0);
		expect(body).not.toContain('bb_xxxxxxxx');
	});
});
