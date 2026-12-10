import { ObjectId } from 'mongodb';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
	calls: [] as { name: string; op: string; filter: unknown }[],
	invalidateUserSessions: vi.fn(async () => undefined),
	getTokenWithClientCredentials: vi.fn(),
	deleteUserInKeycloak: vi.fn()
}));

vi.mock('$lib/db/mongo', () => ({
	default: Promise.resolve({
		db: () => ({
			collection: (name: string) => ({
				deleteMany: async (filter: unknown) => {
					mocks.calls.push({ name, op: 'deleteMany', filter });
				},
				deleteOne: async (filter: unknown) => {
					mocks.calls.push({ name, op: 'deleteOne', filter });
				}
			})
		})
	})
}));

vi.mock('$lib/server/auth', () => ({
	lucia: { invalidateUserSessions: mocks.invalidateUserSessions }
}));

vi.mock('$lib/server/keycloak', () => ({
	getTokenWithClientCredentials: mocks.getTokenWithClientCredentials,
	deleteUserInKeycloak: mocks.deleteUserInKeycloak
}));

import { deleteAccount } from './accounts';

describe('deleteAccount', () => {
	beforeEach(() => {
		mocks.calls.length = 0;
		mocks.invalidateUserSessions.mockClear();
		mocks.getTokenWithClientCredentials.mockReset();
		mocks.deleteUserInKeycloak.mockReset();
	});

	it('deletes api keys for a board-buddy account and still uses that provider name', async () => {
		mocks.getTokenWithClientCredentials.mockResolvedValue({
			ok: true,
			status: 200,
			json: async () => ({ access_token: 'admin-token' })
		});
		mocks.deleteUserInKeycloak.mockResolvedValue({ ok: true, status: 204 });

		await deleteAccount('user-1', 'board-buddy');

		expect(mocks.getTokenWithClientCredentials).toHaveBeenCalledOnce();
		expect(mocks.deleteUserInKeycloak).toHaveBeenCalledWith('user-1', 'admin-token');
		expect(mocks.invalidateUserSessions).toHaveBeenCalledWith('user-1');
		expect(mocks.calls.map((call) => `${call.name}:${call.op}`)).toEqual([
			'api_keys:deleteMany',
			'tasks:deleteMany',
			'emailVerifications:deleteMany',
			'lifecycle_emails:deleteMany',
			'users:deleteOne'
		]);
		expect(mocks.calls[0].filter).toEqual({ user_id: { $in: ['user-1'] } });
	});

	it('deletes string and ObjectId key owners and skips Keycloak for other providers', async () => {
		const userId = '64b7f3c2a1d4e5f60718293a';
		await deleteAccount(userId, 'google');

		expect(mocks.getTokenWithClientCredentials).not.toHaveBeenCalled();
		expect(mocks.deleteUserInKeycloak).not.toHaveBeenCalled();
		const filter = mocks.calls[0].filter as { user_id: { $in: unknown[] } };
		expect(filter.user_id.$in[0]).toBe(userId);
		expect(filter.user_id.$in[1]).toBeInstanceOf(ObjectId);
	});

	it('leaves keys in place when Keycloak deletion fails', async () => {
		mocks.getTokenWithClientCredentials.mockResolvedValue({ ok: false, status: 503 });

		await expect(deleteAccount('user-1', 'board-buddy')).rejects.toThrow(
			/board-buddy|Keycloak|503/
		);
		expect(mocks.calls).toHaveLength(0);
		expect(mocks.invalidateUserSessions).not.toHaveBeenCalled();
	});
});
