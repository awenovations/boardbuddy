import http from 'node:http';
import type { AddressInfo } from 'node:net';
import express, { type Request, type Response } from 'express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { canonicalRedirectLocation, configureApp } from '../../../app-server.js';

describe('canonicalRedirectLocation', () => {
	it('sends http and www hosts to the https apex without a port', () => {
		expect(
			canonicalRedirectLocation({
				headers: { host: 'boardbuddy.cloud', 'x-forwarded-proto': 'http' },
				originalUrl: '/'
			})
		).toBe('https://boardbuddy.cloud/');

		expect(
			canonicalRedirectLocation({
				headers: { host: 'www.boardbuddy.cloud', 'x-forwarded-proto': 'http' },
				originalUrl: '/docs?x=1'
			})
		).toBe('https://boardbuddy.cloud/docs?x=1');

		expect(
			canonicalRedirectLocation({
				headers: { host: 'www.boardbuddy.cloud:443', 'x-forwarded-proto': 'https' },
				originalUrl: '/pricing'
			})
		).toBe('https://boardbuddy.cloud/pricing');
	});

	it('leaves the https apex and local hosts alone', () => {
		expect(
			canonicalRedirectLocation({
				headers: { host: 'boardbuddy.cloud', 'x-forwarded-proto': 'https' },
				originalUrl: '/pricing'
			})
		).toBeNull();

		expect(
			canonicalRedirectLocation({
				headers: { host: 'localhost:3000' },
				protocol: 'http',
				originalUrl: '/'
			})
		).toBeNull();
	});
});

function request(
	port: number,
	path: string,
	headers: Record<string, string>
): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: Buffer }> {
	return new Promise((resolve, reject) => {
		const req = http.request(
			{ hostname: '127.0.0.1', port, path, headers, method: 'GET' },
			(res) => {
				const chunks: Buffer[] = [];
				res.on('data', (chunk) => chunks.push(chunk));
				res.on('end', () =>
					resolve({
						status: res.statusCode ?? 0,
						headers: res.headers,
						body: Buffer.concat(chunks)
					})
				);
			}
		);
		req.on('error', reject);
		req.end();
	});
}

describe('HTTP to HTTPS redirect', () => {
	let server: http.Server;
	let port = 0;

	beforeAll(async () => {
		const app = express();
		configureApp(app, (_req: Request, res: Response) => {
			res.setHeader('Content-Type', 'text/html; charset=utf-8');
			res.end(`<html><body>${'board'.repeat(400)}</body></html>`);
		});
		server = http.createServer(app);
		await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
		port = (server.address() as AddressInfo).port;
	});

	afterAll(async () => {
		await new Promise<void>((resolve, reject) =>
			server.close((error) => (error ? reject(error) : resolve()))
		);
	});

	it('301s http://boardbuddy.cloud/ to the https apex', async () => {
		const response = await request(port, '/', {
			host: 'boardbuddy.cloud',
			'x-forwarded-proto': 'http'
		});

		expect(response.status).toBe(301);
		expect(response.headers.location).toBe('https://boardbuddy.cloud/');
		expect(String(response.headers.location)).not.toContain(':443');
		expect(response.headers['x-powered-by']).toBeUndefined();
	});

	it('301s https://www.boardbuddy.cloud/ without keeping :443', async () => {
		const response = await request(port, '/', {
			host: 'www.boardbuddy.cloud',
			'x-forwarded-proto': 'https'
		});

		expect(response.status).toBe(301);
		expect(response.headers.location).toBe('https://boardbuddy.cloud/');
		expect(String(response.headers.location)).not.toMatch(/:443\b/);
	});

	it('gzip-encodes html and does not advertise Express or a global CORS origin', async () => {
		const page = await request(port, '/', {
			host: 'localhost',
			'x-forwarded-proto': 'https',
			'accept-encoding': 'gzip'
		});

		expect(page.status).toBe(200);
		expect(page.headers['content-encoding']).toBe('gzip');
		expect(page.headers['x-powered-by']).toBeUndefined();
		expect(page.headers['access-control-allow-origin']).toBeUndefined();

		const api = await request(port, '/api/tasks', {
			host: 'localhost',
			'x-forwarded-proto': 'https'
		});
		expect(api.headers['access-control-allow-origin']).toBe('*');
	});
});
