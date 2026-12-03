import { v4 as uuidv4 } from 'uuid';
import { lucia } from '$lib/server/auth';
import mongoDbClient from '$lib/db/mongo';
import type { RequestEvent } from './$types';
import { fail, json } from '@sveltejs/kit';
import { expiredTrialResponse } from '$lib/server/entitlements';
import { notifyTasksChanged } from '$lib/server/task-events';
import { renderTaskDescription } from '$lib/task-description';

export async function POST({ cookies, request }: RequestEvent) {
	const sessionId = cookies.get(lucia.sessionCookieName);

	if (!sessionId) {
		return fail(403, {
			message: 'Forbidden'
		});
	}

	const { user } = await lucia.validateSession(sessionId);

	const blocked = expiredTrialResponse(user);
	if (blocked) return blocked;

	const body = await request.json();

	if (typeof body.description === 'string') {
		body.description = renderTaskDescription(body.description);
	}

	const tasks = (await mongoDbClient).db().collection('tasks');

	const now = Date.now();

	const doc: Record<string, any> = {
		_id: uuidv4(),
		...body,
		order: -1,
		user_id: user?.id,
		createDate: now,
		lastUpdateDate: now
	};

	if (body.cardType) {
		doc.cardType = body.cardType;
	}
	if (body.projectId) {
		doc.project_id = body.projectId;
	}
	// Remove camelCase projectId from doc since we store as project_id
	delete doc.projectId;

	const task = await tasks.insertOne(doc);

	notifyTasksChanged(user?.id);

	return json(await tasks.findOne({ _id: task.insertedId }));
}

export async function PATCH({ cookies, request }: RequestEvent) {
	const sessionId = cookies.get(lucia.sessionCookieName);

	if (!sessionId) {
		return fail(403, {
			message: 'Forbidden'
		});
	}

	// Needed only to key the change notification below.
	const { user } = await lucia.validateSession(sessionId);

	const blocked = expiredTrialResponse(user);
	if (blocked) return blocked;

	const body = await request.json();

	const db = (await mongoDbClient).db();

	const tasksCollection = db.collection('tasks');

	for (const task of body) {
		await tasksCollection.updateOne(
			{ _id: task._id },
			{
				$set: {
					column: task.column,
					order: task.order
				}
			}
		);
	}

	// One notification per reorder, not per card.
	notifyTasksChanged(user?.id);

	return new Response(null, { status: 204 });
}
