import { describe, expect, it } from 'vitest';
import { safeInternalRedirect } from './redirects';

describe('safeInternalRedirect', () => {
	it('allows app and paywall paths, including the checkout return query', () => {
		expect(safeInternalRedirect('/paywall/pay')).toBe('/paywall/pay');
		expect(
			safeInternalRedirect('/paywall/pay/success?payment_intent=pi_123&redirect_status=succeeded')
		).toBe('/paywall/pay/success?payment_intent=pi_123&redirect_status=succeeded');
		expect(safeInternalRedirect('/app/project/abc')).toBe('/app/project/abc');
	});

	it('rejects off-site and protocol-relative return URLs', () => {
		expect(safeInternalRedirect('https://evil.example/paywall')).toBe('/app');
		expect(safeInternalRedirect('//evil.example')).toBe('/app');
		expect(safeInternalRedirect('/application')).toBe('/app');
		expect(safeInternalRedirect(null)).toBe('/app');
		expect(safeInternalRedirect('/signin')).toBe('/app');
	});
});
