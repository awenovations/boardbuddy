import { expect, it } from 'vitest';

/*
 * Regression: the server sanitizer used to load jsdom. jsdom's undici claims Node's global
 * fetch dispatcher when nothing has claimed it yet, as in production where it loads before
 * the first fetch. Afterwards every fetch that set Content-Length failed with
 * "invalid content-length header", which broke Google sign-in (arctic sets it).
 *
 * The test runner has usually claimed the slot already, which hides the bug, so the test
 * empties it, loads the module, and checks that nothing took it. Keep jsdom out of this file.
 */
it('loads on the server without claiming the global fetch dispatcher', async () => {
	const dispatcherKey = Symbol.for('undici.globalDispatcher.1');
	const globals = globalThis as Record<symbol, unknown>;
	const nodeDispatcher = globals[dispatcherKey];

	globals[dispatcherKey] = undefined;
	try {
		await import('$lib/task-description');
		expect(globals[dispatcherKey]).toBeUndefined();
	} finally {
		globals[dispatcherKey] = nodeDispatcher;
	}
});
