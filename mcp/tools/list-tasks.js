import { COLUMNS } from './list-columns.js';
import { TASK_LIST_ARGS, listPayload, projectTask, projectionOptions } from './sanitize-task.js';

/** @param {string} userId @param {import('mongodb').MongoClient} mongoClient @param {Record<string,any>} [args] */
export async function listTasks(userId, mongoClient, args = {}) {
	const options = projectionOptions(args);
	const tasks = mongoClient.db().collection('tasks');

	/** @type {Record<string, any>} */
	const filter = { user_id: userId };

	if (args.project_id) {
		filter.project_id = args.project_id;
	} else if (args.root_only) {
		filter.$or = [{ project_id: null }, { project_id: { $exists: false } }];
	}

	if (args.column) {
		filter.column = args.column;
	}

	const total = await tasks.countDocuments(filter);
	const results = await tasks
		.find(filter)
		.sort({ order: 1, createDate: -1 })
		.limit(options.limit)
		.toArray();

	const projected = results.map((task) => projectTask(task, options));

	return { content: [{ type: 'text', text: JSON.stringify(listPayload(projected, total)) }] };
}

export const listTasksDefinition = {
	name: 'list_tasks',
	description:
		'List tasks for the authenticated user. Diagram SVG and draw.io XML are omitted unless include_diagrams is true. At most 50 cards are returned unless limit is set; the payload reports total and truncated. Filter by project_id, column, or root_only before raising the limit.',
	inputSchema: {
		type: 'object',
		properties: {
			project_id: {
				type: 'string',
				description: 'Filter tasks belonging to this project ID.'
			},
			column: {
				type: 'string',
				enum: COLUMNS,
				description: 'Filter tasks in this column.'
			},
			root_only: {
				type: 'boolean',
				description: 'If true, returns only root-level tasks not inside any project.'
			},
			...TASK_LIST_ARGS
		},
		additionalProperties: false
	}
};
