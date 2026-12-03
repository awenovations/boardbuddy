import { handler } from './build/handler.js';
import winston from 'winston';
import express from 'express';
import { configureApp } from './app-server.js';

const logger = winston.createLogger({
	level: 'info',
	format: winston.format.combine(
		winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
		winston.format.errors({ stack: true }),
		winston.format.colorize(),
		winston.format.printf(({ timestamp, level, message, stack }) => {
			return `${timestamp} [${level}]: ${stack || message}`;
		})
	),
	transports: [
		new winston.transports.Console({
			handleExceptions: true
		})
	],
	exitOnError: false
});

const app = configureApp(express(), handler, {
	logRequest(req, res, next) {
		const start = Date.now();

		res.on('finish', () => {
			const duration = Date.now() - start;
			logger.info(`${req.method} ${req.url} ${res.statusCode} ${duration}ms`, {
				ip: req.ip,
				query: req.query,
				body: req.body
			});
		});

		next();
	}
});

process.on('unhandledRejection', (reason) => {
	logger.error('Unhandled Rejection', { reason });
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
	console.log(`Server running on http://localhost:${port}`);
});
