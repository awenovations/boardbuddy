import type { Handle } from '@sveltejs/kit';

export function isCsrfAllowedPath(pathname: string, requestUrl: string, allowedPaths: string[]) {
	return allowedPaths.some((path) => {
		if (!path) return false;
		if (requestUrl.startsWith(path)) return true;
		return pathname === path || pathname.startsWith(path.endsWith('/') ? path : `${path}/`);
	});
}

export function csrf(allowedPaths: string[], allowedOrigins: string[] = []): Handle {
	return async ({ event, resolve }) => {
		const { method, url, headers } = event.request;

		const isFormSubmission =
			['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) &&
			['application/x-www-form-urlencoded', 'multipart/form-data', 'text/plain'].includes(
				headers.get('content-type') || ''
			);

		if (isFormSubmission && !isCsrfAllowedPath(event.url.pathname, url, allowedPaths)) {
			const origin = headers.get('origin');

			if (!origin || !allowedOrigins.includes(origin)) {
				return new Response('CSRF token validation failed', { status: 403 });
			}
		}

		return resolve(event);
	};
}
