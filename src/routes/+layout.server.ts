import { redirect } from '@sveltejs/kit';
import { isTrialExpired } from '$lib/server/entitlements';
import { safeInternalRedirect } from '$lib/server/redirects';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, url }) => {
	const { user } = locals;

	const { searchParams } = url;

	let errorMessage: string | null = null;

	if (searchParams.get('error') === 'OAuthAccountNotLinked') {
		errorMessage = 'This account already exists in our system';
	} else if (
		searchParams.get('error') === 'CredentialsSignin' &&
		searchParams.get('code') === 'credentials'
	) {
		errorMessage = 'Username or password is incorrect';
	}

	if (!user && url.pathname.startsWith('/app')) {
		throw redirect(302, '/signin');
	} else if (user && url.pathname.startsWith('/signup')) {
		throw redirect(302, '/app');
	} else if (user && url.pathname.startsWith('/signin')) {
		throw redirect(302, safeInternalRedirect(url.searchParams.get('redirect')));
	}

	if (user && url.pathname.startsWith('/app') && isTrialExpired(user)) {
		throw redirect(302, '/paywall');
	}

	return {
		user: user
			? {
					_id: user.id,
					id: user.id,
					email: user.email,
					name: user.name,
					role: user.role,
					createdDate: user.createdDate,
					authProvider: user.authProvider
				}
			: null,
		errorMessage
	};
};
