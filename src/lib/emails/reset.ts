import { v4 as uuidv4 } from 'uuid';
import mongoDbClient from '$lib/db/mongo';
import { SENDERS, sendMail } from '$lib/server/mailer';
import { resetEmailTemplate } from './reset-email-template';

export const sendReset = async (to: string, host: string) => {
	const db = (await mongoDbClient).db();

	const passwordResetCollection = db.collection('passwordResets');

	passwordResetCollection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });

	const usersCollection = db.collection('users');

	const user = await usersCollection.findOne({ email: to });

	if (!user) return;

	const _id = uuidv4();

	const expiresAt = new Date();
	expiresAt.setSeconds(expiresAt.getSeconds() + 14400);

	await passwordResetCollection.insertOne({
		_id,
		email: to,
		expiresAt
		// Password-reset ids are UUID strings, matching the historical rows.
	} as never);

	const url = `${host}/pwd-reset/${_id}`;

	const subject = 'Did you just ask for a password reset?';
	const text = `Go here to reset your password: ${host}/pwd-reset/${_id}`;
	const html = resetEmailTemplate
		.replace(/{{name}}/g, () => user.name)
		.replace(/{{reset_url}}/g, () => url);

	try {
		await sendMail({
			from: SENDERS.reset,
			to,
			subject,
			text,
			html
		});
	} catch (error) {
		console.log(error);
	}
};
