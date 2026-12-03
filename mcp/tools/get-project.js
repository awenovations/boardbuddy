import { TASK_LIST_ARGS, NEXT_HINT, projectTask, projectionOptions } from './sanitize-task.js';

/** @param {string} userId @param {import('mongodb').MongoClient} mongoClient @param {Record<string,any>} args */
export async function getProject(userId, mongoClient, args) {
	const options = projectionOptions(args);
	const tasks = mongoClient.db().collection('tasks');

	const project = await tasks.findOne({ _id: args.project_id, user_id: userId });
	if (!project) throw new Error(`Project ${args.project_id} not found`);
	if (project.cardType !== 'project')
		throw new Error(`Task ${args.project_id} is not a project card`);

	const childFilter = { project_id: args.project_id, user_id: userId };
	const total = await tasks.countDocuments(childFilter);
	const children = await tasks
		.find(childFilter)
		.sort({ order: 1, createDate: -1 })
		.limit(options.limit)
		.toArray();

	/** @type {{ project: any, children: any[], total: number, truncated: boolean, next_hint?: string }} */
	const payload = {
		project: projectTask(project, options),
		children: children.map((child) => projectTask(child, options)),
		total,
		truncated: total > children.length
	};
	if (payload.truncated) payload.next_hint = NEXT_HINT;

	return {
		content: [{ type: 'text', text: JSON.stringify(payload) }]
	};
}

export const getProjectDefinition = {
	name: 'get_project',
	description:
		'Get a project card and its child tasks. Diagram SVG and draw.io XML are omitted from descriptions unless include_diagrams is true. Children default to 50; the payload reports total and truncated.',
	inputSchema: {
		type: 'object',
		required: ['project_id'],
		properties: {
			project_id: { type: 'string', description: 'The _id of the project card' },
			...TASK_LIST_ARGS
		},
		additionalProperties: false
	}
};
