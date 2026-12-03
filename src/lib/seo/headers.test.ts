import { describe, expect, it } from 'vitest';
import { isNoindexPath } from './headers';

describe('isNoindexPath', () => {
	it('noindexes private routes and leaves the sign-in pages crawlable', () => {
		expect(isNoindexPath('/paywall')).toBe(true);
		expect(isNoindexPath('/paywall/pay')).toBe(true);
		expect(isNoindexPath('/app/project/1')).toBe(true);
		expect(isNoindexPath('/api/tasks')).toBe(true);
		expect(isNoindexPath('/mcp/sse')).toBe(true);
		expect(isNoindexPath('/pwd-reset/request')).toBe(true);
		expect(isNoindexPath('/verify-email/token')).toBe(true);
		expect(isNoindexPath('/signout')).toBe(true);
		expect(isNoindexPath('/signin')).toBe(false);
		expect(isNoindexPath('/signup')).toBe(false);
		expect(isNoindexPath('/pricing')).toBe(false);
		expect(isNoindexPath('/')).toBe(false);
	});
});
