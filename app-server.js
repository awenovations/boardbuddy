// @ts-nocheck
import compression from 'compression';

const ORIGIN = 'https://boardbuddy.cloud';

function header(value) {
	return (Array.isArray(value) ? value[0] : value || '').split(',')[0].trim().toLowerCase();
}

/** 301 target for the public hosts, or null for localhost and the https apex. */
export function canonicalRedirectLocation(req) {
	const headers = req.headers || {};
	const host = header(headers['x-forwarded-host'] || headers.host).replace(/:\d+$/, '');
	const proto =
		header(headers['x-forwarded-proto']) || String(req.protocol || 'http').toLowerCase();
	if (host !== 'boardbuddy.cloud' && host !== 'www.boardbuddy.cloud') return null;
	if (proto === 'https' && host === 'boardbuddy.cloud') return null;
	const uri = req.originalUrl || req.url || '/';
	return ORIGIN + (uri.startsWith('/') ? uri : `/${uri}`);
}

export function canonicalHostRedirect(req, res, next) {
	const location = canonicalRedirectLocation(req);
	if (!location) return next();
	res.statusCode = 301;
	res.setHeader('Location', location);
	res.end();
}

function corsPath(path) {
	return path === '/api' || path.startsWith('/api/') || path === '/mcp' || path.startsWith('/mcp/');
}

export function configureApp(app, handler) {
	app.disable('x-powered-by');
	app.use(canonicalHostRedirect);
	app.use((req, res, next) => {
		if (!corsPath(req.path)) return next();
		res.setHeader('Access-Control-Allow-Origin', '*');
		res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
		res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
		if (req.method === 'OPTIONS') return res.sendStatus(200);
		next();
	});
	app.use(compression());
	app.use(handler);
	return app;
}
