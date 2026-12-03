import { describe, expect, it } from 'vitest';
import { GET as robots } from '../../routes/robots.txt/+server';
import { GET as sitemap } from '../../routes/sitemap.xml/+server';

describe('robots.txt', () => {
	it('returns the public crawl rules', async () => {
		const response = robots();
		expect(response.status).toBe(200);
		expect(response.headers.get('content-type')).toContain('text/plain');

		const body = await response.text();
		expect(body).toContain('User-agent: *');
		expect(body).toContain('Allow: /');
		expect(body).toContain('Disallow: /app');
		expect(body).toContain('Disallow: /api/');
		expect(body).toContain('Disallow: /mcp/');
		expect(body).toContain('Disallow: /paywall');
		expect(body).toContain('Disallow: /pwd-reset');
		expect(body).toContain('Disallow: /verify-email');
		expect(body).toContain('Disallow: /signout');
		expect(body).toContain('Disallow: /relay-oDVs');
		expect(body).toContain('Disallow: /icons/');
		expect(body).toContain('Sitemap: https://boardbuddy.cloud/sitemap.xml');
		expect(body).not.toMatch(/Disallow:\s*\/signin/);
		expect(body).not.toMatch(/Disallow:\s*\/signup/);
	});
});

describe('sitemap.xml', () => {
	it('lists the indexable marketing URLs', async () => {
		const response = sitemap();
		expect(response.status).toBe(200);
		expect(response.headers.get('content-type')).toContain('application/xml');

		const body = await response.text();
		expect(body).toContain('<loc>https://boardbuddy.cloud/</loc>');
		expect(body).toContain('<loc>https://boardbuddy.cloud/pricing</loc>');
		expect(body).toContain('<loc>https://boardbuddy.cloud/docs</loc>');
		expect(body).not.toContain('kanban-mcp-server');
	});
});
