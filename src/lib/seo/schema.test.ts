import { describe, expect, it } from 'vitest';
import { organizationLd, softwareApplicationLd, websiteLd } from './schema';

function keysDeep(value: unknown, found: string[] = []): string[] {
	if (!value || typeof value !== 'object') return found;
	for (const [key, child] of Object.entries(value)) {
		found.push(key);
		keysDeep(child, found);
	}
	return found;
}

describe('schema.org JSON-LD', () => {
	it('describes the shipped product without ratings or reviews', () => {
		expect(softwareApplicationLd['@id']).toBe('https://boardbuddy.cloud/#software');
		expect(softwareApplicationLd.offers).toMatchObject({
			'@type': 'Offer',
			name: 'BoardBuddy Lifetime Access',
			price: '30.00',
			priceCurrency: 'USD',
			url: 'https://boardbuddy.cloud/pricing'
		});

		const features = softwareApplicationLd.featureList as string[];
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
			expect(features.some((feature) => feature.includes(tool))).toBe(true);
		}

		const keys = keysDeep(softwareApplicationLd);
		expect(keys).not.toContain('aggregateRating');
		expect(keys).not.toContain('review');
	});

	it('publishes the organization and website ids', () => {
		expect(organizationLd['@id']).toBe('https://boardbuddy.cloud/#org');
		expect(organizationLd.founder).toMatchObject({
			name: 'Benjamin Knox',
			url: 'https://knox.pro'
		});
		expect(websiteLd['@id']).toBe('https://boardbuddy.cloud/#website');
		expect(websiteLd.url).toBe('https://boardbuddy.cloud/');
	});
});
