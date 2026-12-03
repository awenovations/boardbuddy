export const SITE_ORIGIN = 'https://boardbuddy.cloud';

/**
 * Absolute canonical URL for a path or absolute URL.
 * Query strings and hashes are removed. A trailing slash is kept only for `/`.
 */
export function canonicalUrl(input: string | null | undefined): string {
	let path = (input ?? '').trim();

	if (/^https?:\/\//i.test(path)) {
		try {
			const url = new URL(path);
			path = `${url.pathname}${url.search}${url.hash}`;
		} catch {
			path = '/';
		}
	}

	const hashIndex = path.indexOf('#');
	if (hashIndex >= 0) path = path.slice(0, hashIndex);

	const queryIndex = path.indexOf('?');
	if (queryIndex >= 0) path = path.slice(0, queryIndex);

	if (!path.startsWith('/')) path = `/${path}`;
	path = path.replace(/\/{2,}/g, '/');
	if (path.length > 1) path = path.replace(/\/+$/, '');
	if (path === '') path = '/';

	return `${SITE_ORIGIN}${path}`;
}

/** Turn a site-relative asset path into an absolute https URL. */
export function absoluteAssetUrl(asset: string): string {
	if (/^https?:\/\//i.test(asset)) return asset;
	const path = asset.startsWith('/') ? asset : `/${asset}`;
	return `${SITE_ORIGIN}${path}`;
}
