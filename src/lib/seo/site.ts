export const SITE_ORIGIN = 'https://boardbuddy.cloud';

/** Canonical URL: no query, no hash, trailing slash only on `/`. */
export function canonicalUrl(input: string | null | undefined): string {
	let path = (input ?? '').trim();
	if (/^https?:\/\//i.test(path)) {
		try {
			path = new URL(path).pathname;
		} catch {
			path = '/';
		}
	}
	path = path.split('#')[0].split('?')[0];
	if (!path.startsWith('/')) path = `/${path}`;
	if (path.length > 1) path = path.replace(/\/+$/, '');
	return `${SITE_ORIGIN}${path || '/'}`;
}

export function absoluteAssetUrl(asset: string): string {
	if (/^https?:\/\//i.test(asset)) return asset;
	return `${SITE_ORIGIN}${asset.startsWith('/') ? asset : `/${asset}`}`;
}
