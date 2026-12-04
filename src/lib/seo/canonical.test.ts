import { describe, expect, it } from 'vitest';
import { canonicalUrl } from './site';

describe('canonicalUrl', () => {
	it('keeps the root slash', () => {
		expect(canonicalUrl('/')).toBe('https://boardbuddy.cloud/');
		expect(canonicalUrl('')).toBe('https://boardbuddy.cloud/');
		expect(canonicalUrl(null)).toBe('https://boardbuddy.cloud/');
	});

	it('strips a trailing slash, query string, and hash', () => {
		expect(canonicalUrl('/pricing/')).toBe('https://boardbuddy.cloud/pricing');
		expect(canonicalUrl('/pricing/?plan=lifetime')).toBe('https://boardbuddy.cloud/pricing');
		expect(canonicalUrl('/docs#setup')).toBe('https://boardbuddy.cloud/docs');
		expect(canonicalUrl('/pricing///')).toBe('https://boardbuddy.cloud/pricing');
	});

	it('accepts a path without a leading slash and an absolute URL', () => {
		expect(canonicalUrl('pricing')).toBe('https://boardbuddy.cloud/pricing');
		expect(canonicalUrl('https://boardbuddy.cloud/pricing/?x=1#buy')).toBe(
			'https://boardbuddy.cloud/pricing'
		);
		expect(canonicalUrl('http://www.boardbuddy.cloud/docs/')).toBe('https://boardbuddy.cloud/docs');
	});
});
