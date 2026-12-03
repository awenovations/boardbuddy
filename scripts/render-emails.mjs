import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const base = process.env.EMAIL_PREVIEW_BASE ?? 'http://127.0.0.1:5173';
const out = process.env.EMAIL_PREVIEW_OUT ?? 'email-previews';

const keys = (
	process.env.EMAIL_PREVIEW_KEYS ??
	'trial_welcome_d0,trial_diagrams_d2,trial_ending_h60,paid_welcome,winback_d5'
)
	.split(',')
	.map((key) => key.trim())
	.filter(Boolean);

const emailShots = [
	['desktop-light', { width: 1280, height: 800 }, 'light'],
	['desktop-dark', { width: 1280, height: 800 }, 'dark'],
	['mobile', { width: 390, height: 844 }, 'light']
];

const unsubscribeShots = [
	['desktop-light', { width: 1280, height: 800 }, 'light'],
	['desktop-dark', { width: 1280, height: 800 }, 'dark'],
	['mobile-light', { width: 390, height: 844 }, 'light'],
	['mobile-dark', { width: 390, height: 844 }, 'dark']
];

await mkdir(out, { recursive: true });
const browser = await chromium.launch();

const emailShotNames = new Set(
	(process.env.EMAIL_PREVIEW_SHOTS ?? emailShots.map(([name]) => name).join(','))
		.split(',')
		.map((name) => name.trim())
		.filter(Boolean)
);
const unsubShotNames = new Set(
	(process.env.EMAIL_PREVIEW_UNSUB ?? unsubscribeShots.map(([name]) => name).join(','))
		.split(',')
		.map((name) => name.trim())
		.filter(Boolean)
);

for (const [name, viewport, colorScheme] of emailShots) {
	if (!emailShotNames.has(name)) continue;
	const context = await browser.newContext({ viewport, colorScheme });
	const page = await context.newPage();
	await page.emulateMedia({ colorScheme });
	for (const key of keys) {
		await page.goto(`${base}/dev/emails/${key}?fixture=cards`, { waitUntil: 'load' });
		await page.screenshot({ path: `${out}/${key}.${name}.png`, fullPage: true });
	}
	await context.close();
}

const linkResponse = await fetch(`${base}/dev/emails/unsubscribe-link`);
if (!linkResponse.ok) {
	throw new Error(`Could not load unsubscribe preview link (${linkResponse.status})`);
}
const { url } = await linkResponse.json();

for (const [name, viewport, colorScheme] of unsubscribeShots) {
	if (!unsubShotNames.has(name)) continue;
	const context = await browser.newContext({ viewport, colorScheme });
	const page = await context.newPage();
	await page.emulateMedia({ colorScheme });
	await page.goto(`${base}${url}`, { waitUntil: 'load' });
	await page.screenshot({ path: `${out}/unsubscribe.${name}.png`, fullPage: true });
	await context.close();
}

await browser.close();
console.log(`Wrote email screenshots to ${out}`);
