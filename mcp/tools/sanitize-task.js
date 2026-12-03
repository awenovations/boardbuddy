export const DIAGRAM_OMITTED_PLACEHOLDER = '[draw.io diagram omitted; pass include_diagrams: true]';

export const NEXT_HINT = 'Pass a smaller filter (column/project_id) or a higher limit.';

export const DEFAULT_TASK_LIMIT = 50;

const IMG_TAG = /<img\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
const DATA_DRAWIO_ATTR = /\sdata-drawio\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;
const SVG_DATA_URI = /data:image\/svg\+xml(?:;[^,\s"'<>)]*)?,[^\s"'<>)]*/gi;

/** @param {string} tag */
function isDiagramImage(tag) {
	return (
		/data-drawio\s*=/i.test(tag) || /data:image\/svg\+xml/i.test(tag) || /drawio-diagram/i.test(tag)
	);
}

/**
 * Remove draw.io SVG data-URIs and `data-drawio` XML from rich-text HTML.
 * @param {string} html
 */
export function stripDiagramsFromHtml(html) {
	if (typeof html !== 'string' || html.length === 0) return html;

	const withoutImages = html.replace(IMG_TAG, (tag) =>
		isDiagramImage(tag) ? DIAGRAM_OMITTED_PLACEHOLDER : tag
	);
	return withoutImages
		.replace(DATA_DRAWIO_ATTR, '')
		.replace(SVG_DATA_URI, DIAGRAM_OMITTED_PLACEHOLDER);
}

/** @param {unknown} value */
export function normalizeLimit(value) {
	if (value === undefined || value === null || value === '') return DEFAULT_TASK_LIMIT;
	const parsed = Number(value);
	if (!Number.isFinite(parsed) || parsed < 1) return DEFAULT_TASK_LIMIT;
	return Math.floor(parsed);
}

/**
 * Defaults: keep descriptions, strip diagrams, cap at 50.
 * `summary: true` drops the description unless `include_description` is explicitly true.
 */
/**
 * @param {{ summary?: boolean, include_diagrams?: boolean, include_description?: boolean, limit?: unknown }} [args]
 */
export function projectionOptions(args = {}) {
	const summary = args.summary === true;
	const includeDiagrams = args.include_diagrams === true;
	const includeDescription =
		args.include_description === undefined ? !summary : args.include_description === true;

	return {
		summary,
		includeDiagrams,
		includeDescription,
		limit: normalizeLimit(args.limit)
	};
}

/**
 * @param {Record<string, any>} task
 * @param {{ summary: boolean, includeDiagrams: boolean, includeDescription: boolean }} options
 * @returns {Record<string, any>}
 */
export function projectTask(task, options) {
	if (!task || typeof task !== 'object') return task;

	const description = () =>
		options.includeDiagrams || typeof task.description !== 'string'
			? task.description
			: stripDiagramsFromHtml(task.description);

	if (options.summary) {
		/** @type {Record<string, any>} */
		const projected = {
			_id: task._id,
			id: task._id,
			title: task.taskName ?? task.title ?? '',
			column: task.column,
			order: task.order,
			taskType: task.taskType ?? task.type ?? '',
			type: task.taskType ?? task.type ?? '',
			cardType: task.cardType ?? task.card_type,
			card_type: task.cardType ?? task.card_type,
			project_id: task.project_id ?? null,
			assignee: task.assignee ?? ''
		};

		if (options.includeDescription && task.description !== undefined) {
			projected.description = description();
		}

		return projected;
	}

	const clone = { ...task };
	if (!options.includeDescription) {
		delete clone.description;
		return clone;
	}
	if (typeof clone.description === 'string' && !options.includeDiagrams) {
		clone.description = stripDiagramsFromHtml(clone.description);
	}
	return clone;
}

/**
 * @param {unknown[]} tasks
 * @param {number} total
 */
export function listPayload(tasks, total) {
	const truncated = total > tasks.length;
	/** @type {{ tasks: unknown[], total: number, truncated: boolean, next_hint?: string }} */
	const payload = { tasks, total, truncated };
	if (truncated) payload.next_hint = NEXT_HINT;
	return payload;
}

export const TASK_LIST_ARGS = {
	include_diagrams: {
		type: 'boolean',
		description:
			'When true, include draw.io SVG and diagram XML in descriptions. Defaults to false. Diagram blobs are replaced with a short placeholder.'
	},
	summary: {
		type: 'boolean',
		description:
			'When true, return only id, title, column, order, type, card type, project_id, and assignee. Description is omitted unless include_description is true. Defaults to false.'
	},
	include_description: {
		type: 'boolean',
		description:
			'When false, omit description. Defaults to false when summary is true, and true otherwise.'
	},
	limit: {
		type: 'integer',
		minimum: 1,
		description:
			'Maximum number of cards to return. Defaults to 50. The response includes total and truncated, plus next_hint when more cards match. Filter with column or project_id before raising the limit.'
	}
};
