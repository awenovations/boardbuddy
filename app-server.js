import compression from 'compression';
import { canonicalHostRedirect } from './canonical-redirect.js';

export function isPublicApiPath(path) {
	return path === '/api' || path.startsWith('/api/') || path === '/mcp' || path.startsWith('/mcp/');
}

/**
 * Express front door in front of the SvelteKit handler.
 * Dynamic HTML is user-aware, so this does not set Cache-Control: public on it.
 *
 * @param {import('express').Express} app
 * @param {import('express').RequestHandler} handler
 * @param {{ logRequest?: import('express').RequestHandler }} [options]
 */
export function configureApp(app, handler, options = {}) {
	app.disable('x-powered-by');
	app.set('trust proxy', true);

	app.use(canonicalHostRedirect);

	if (options.logRequest) {
		app.use(options.logRequest);
	}

	app.use((req, res, next) => {
		if (!isPublicApiPath(req.path)) {
			next();
			return;
		}

		res.setHeader('Access-Control-Allow-Origin', '*');
		res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
		res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

		if (req.method === 'OPTIONS') {
			res.sendStatus(200);
			return;
		}

		next();
	});

	app.use(compression());
	app.use(handler);

	return app;
}
