import { describe, expect, it } from 'vitest';
import { createTask } from './create-task.js';
import { getProject, getProjectDefinition } from './get-project.js';
import { listTasks, listTasksDefinition } from './list-tasks.js';
import { DIAGRAM_OMITTED_PLACEHOLDER, NEXT_HINT, stripDiagramsFromHtml } from './sanitize-task.js';

function match(doc, filter) {
	for (const [key, value] of Object.entries(filter)) {
		if (key === '$or') {
			if (!value.some((branch) => match(doc, branch))) return false;
			continue;
		}
		if (value && typeof value === 'object' && '$exists' in value) {
			const exists = Object.prototype.hasOwnProperty.call(doc, key) && doc[key] !== undefined;
			if (value.$exists !== exists) return false;
			continue;
		}
		if (doc[key] !== value) return false;
	}
	return true;
}

function memoryTasks(seed = []) {
	const docs = seed.map((doc) => ({ ...doc }));
	return {
		docs,
		db() {
			const api = {
				async countDocuments(filter) {
					return docs.filter((doc) => match(doc, filter)).length;
				},
				async findOne(filter) {
					return docs.find((doc) => match(doc, filter)) ?? null;
				},
				async insertOne(doc) {
					docs.push({ ...doc });
					return { insertedId: doc._id };
				},
				find(filter) {
					let rows = docs.filter((doc) => match(doc, filter));
					let lim = rows.length;
					return {
						sort(spec) {
							rows = [...rows].sort((a, b) => {
								for (const [key, dir] of Object.entries(spec)) {
									const av = a[key] ?? 0;
									const bv = b[key] ?? 0;
									if (av < bv) return -1 * dir;
									if (av > bv) return 1 * dir;
								}
								return 0;
							});
							return this;
						},
						limit(n) {
							lim = n;
							return this;
						},
						async toArray() {
							return rows.slice(0, lim).map((row) => ({ ...row }));
						}
					};
				}
			};
			return { collection: () => api };
		}
	};
}

const SVG = `data:image/svg+xml;base64,${'A'.repeat(80_000)}`;
const DRAWIO = 'B'.repeat(40_000);
const DESCRIPTION = `<p>Keep me</p><img class="drawio-diagram" src="${SVG}" data-drawio="${DRAWIO}"><img src="https://cdn.example/photo.png" alt="photo">`;

describe('stripDiagramsFromHtml', () => {
	it('replaces diagram images and leaves ordinary images', () => {
		const stripped = stripDiagramsFromHtml(DESCRIPTION);
		expect(stripped).toContain('Keep me');
		expect(stripped).toContain('https://cdn.example/photo.png');
		expect(stripped).toContain(DIAGRAM_OMITTED_PLACEHOLDER);
		expect(stripped).not.toContain('data:image/svg+xml');
		expect(stripped).not.toContain('data-drawio');
		expect(stripped).not.toContain(DRAWIO);
	});

	it('strips a data-drawio attribute and a bare svg data uri outside an img tag', () => {
		const html = `<div data-drawio="${DRAWIO}">note data:image/svg+xml;base64,${'C'.repeat(100)}</div>`;
		const stripped = stripDiagramsFromHtml(html);
		expect(stripped).not.toContain('data-drawio');
		expect(stripped).not.toContain('data:image/svg+xml');
		expect(stripped).toContain(DIAGRAM_OMITTED_PLACEHOLDER);
	});
});

describe('list_tasks', () => {
	const tasks = Array.from({ length: 60 }, (_, index) => ({
		_id: `task-${index}`,
		user_id: 'user-1',
		taskName: `Task ${index}`,
		description: index === 0 ? DESCRIPTION : 'plain',
		column: index % 2 === 0 ? 'backlog' : 'ready',
		order: index,
		createDate: 1_000 - index,
		taskType: 'bug',
		cardType: 'task',
		assignee: 'Ada',
		...(index >= 50 ? { project_id: 'project-1' } : {})
	}));

	it('strips diagrams, defaults to 50, and reports truncation', async () => {
		const client = memoryTasks(tasks);
		const before = Buffer.byteLength(JSON.stringify(tasks.slice(0, 50), null, 2));
		const result = await listTasks('user-1', client, {});
		const text = result.content[0].text;
		const payload = JSON.parse(text);
		const after = Buffer.byteLength(text);

		expect(payload.total).toBe(60);
		expect(payload.truncated).toBe(true);
		expect(payload.next_hint).toBe(NEXT_HINT);
		expect(payload.tasks).toHaveLength(50);
		expect(payload.tasks[0]._id).toBe('task-0');
		expect(payload.tasks[0].description).toContain('Keep me');
		expect(text).not.toContain('data:image/svg+xml');
		expect(text).not.toContain('data-drawio');
		expect(after).toBeLessThan(before);
		console.info(`list_tasks diagram payload bytes: before=${before} after=${after}`);
	});

	it('returns the diagram only when include_diagrams is true', async () => {
		const result = await listTasks('user-1', memoryTasks(tasks), {
			include_diagrams: true,
			limit: 1
		});
		const payload = JSON.parse(result.content[0].text);
		expect(payload.truncated).toBe(true);
		expect(payload.total).toBe(60);
		expect(payload.tasks[0].description).toContain('data:image/svg+xml');
		expect(payload.tasks[0].description).toContain('data-drawio');
	});

	it('keeps project, column, and root filters', async () => {
		const client = memoryTasks(tasks);

		const byColumn = JSON.parse(
			(await listTasks('user-1', client, { column: 'ready', limit: 100 })).content[0].text
		);
		expect(byColumn.tasks.every((task) => task.column === 'ready')).toBe(true);
		expect(byColumn.truncated).toBe(false);

		const byProject = JSON.parse(
			(await listTasks('user-1', client, { project_id: 'project-1' })).content[0].text
		);
		expect(byProject.total).toBe(10);
		expect(byProject.tasks.every((task) => task.project_id === 'project-1')).toBe(true);

		const roots = JSON.parse(
			(await listTasks('user-1', client, { root_only: true, limit: 100 })).content[0].text
		);
		expect(roots.total).toBe(50);
		expect(roots.tasks.every((task) => task.project_id == null)).toBe(true);
	});

	it('can omit the description with summary', async () => {
		const payload = JSON.parse(
			(await listTasks('user-1', memoryTasks(tasks), { summary: true, limit: 1 })).content[0].text
		);
		expect(payload.tasks[0]).toMatchObject({
			_id: 'task-0',
			id: 'task-0',
			title: 'Task 0',
			column: 'backlog',
			type: 'bug',
			card_type: 'task',
			assignee: 'Ada'
		});
		expect(payload.tasks[0].description).toBeUndefined();
	});

	it('advertises the new arguments without dropping the existing filters', () => {
		const properties = listTasksDefinition.inputSchema.properties;
		expect(properties.project_id).toBeTruthy();
		expect(properties.column).toBeTruthy();
		expect(properties.root_only).toBeTruthy();
		expect(properties.include_diagrams).toBeTruthy();
		expect(properties.summary).toBeTruthy();
		expect(properties.include_description).toBeTruthy();
		expect(properties.limit).toBeTruthy();
		expect(listTasksDefinition.inputSchema.required).toBeUndefined();
	});
});

describe('get_project and create_task', () => {
	it('strips diagrams on the project and its children and reports a short child list', async () => {
		const children = Array.from({ length: 3 }, (_, index) => ({
			_id: `child-${index}`,
			user_id: 'user-1',
			project_id: 'project-1',
			taskName: `Child ${index}`,
			description: index === 1 ? DESCRIPTION : 'plain',
			column: 'backlog',
			order: index,
			cardType: 'task'
		}));
		const client = memoryTasks([
			{
				_id: 'project-1',
				user_id: 'user-1',
				taskName: 'Project',
				description: DESCRIPTION,
				cardType: 'project',
				column: 'backlog',
				order: 0
			},
			...children,
			...Array.from({ length: 55 }, (_, index) => ({
				_id: `extra-${index}`,
				user_id: 'user-1',
				project_id: 'project-1',
				taskName: `Extra ${index}`,
				description: 'plain',
				column: 'ready',
				order: index + 10,
				cardType: 'task'
			}))
		]);

		const payload = JSON.parse(
			(await getProject('user-1', client, { project_id: 'project-1' })).content[0].text
		);
		expect(payload.project.description).not.toContain('data:image/svg+xml');
		expect(payload.project.description).toContain(DIAGRAM_OMITTED_PLACEHOLDER);
		expect(JSON.stringify(payload.children)).not.toContain('data-drawio');
		expect(payload.total).toBe(58);
		expect(payload.truncated).toBe(true);
		expect(payload.children).toHaveLength(50);
		expect(payload.next_hint).toBe(NEXT_HINT);

		const full = JSON.parse(
			(
				await getProject('user-1', client, {
					project_id: 'project-1',
					include_diagrams: true,
					limit: 5
				})
			).content[0].text
		);
		expect(full.project.description).toContain('data:image/svg+xml');
		expect(getProjectDefinition.inputSchema.required).toEqual(['project_id']);
		expect(getProjectDefinition.inputSchema.properties.include_diagrams).toBeTruthy();
	});

	it('does not echo a diagram blob from create_task', async () => {
		const client = memoryTasks();
		const result = await createTask('user-1', client, {
			title: 'Diagram',
			description: DESCRIPTION,
			column: 'backlog'
		});
		const text = result.content[0].text;
		const card = JSON.parse(text);
		expect(card.taskName).toBe('Diagram');
		expect(card.description).toContain('Keep me');
		expect(text).not.toContain('data:image/svg+xml');
		expect(text).not.toContain('data-drawio');
		expect(client.docs[0].description).toContain('data:image/svg+xml');
	});
});
