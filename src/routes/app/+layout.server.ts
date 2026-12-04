import type { Db } from 'mongodb';
import mongoDbClient from '$lib/db/mongo';
import { shouldShowTrialBanner, trialSnapshot, type TrialStats } from '$lib/trial';

import type { LayoutServerLoad } from './$types';

const emptyStats = (): TrialStats => ({
	cardCount: 0,
	diagramCount: 0,
	hasKey: false,
	keyUsed: false
});

const loadTrialStats = async (db: Db, userId: string): Promise<TrialStats> => {
	const tasks = db.collection('tasks');
	const [cardCount, diagramCount, keys] = await Promise.all([
		tasks.countDocuments({ user_id: userId }),
		tasks.countDocuments({
			user_id: userId,
			$or: [{ description: /data-drawio/ }, { body: /data-drawio/ }]
		}),
		db
			.collection('api_keys')
			.find({ user_id: userId }, { projection: { last_used: 1 } })
			.toArray()
	]);

	return {
		cardCount,
		diagramCount,
		hasKey: keys.length > 0,
		keyUsed: keys.some((key) => key.last_used != null)
	};
};

export const load: LayoutServerLoad = async ({ locals }) => {
	const { user } = locals;
	const client = (await mongoDbClient).db();
	const collection = client.collection('tasks');

	let allProjects: Array<{ _id: unknown; taskName?: string; project_id?: string; order?: number }> =
		[];

	try {
		allProjects = await collection
			.find(
				{ user_id: user?.id, cardType: 'project' },
				{ projection: { _id: 1, taskName: 1, project_id: 1, order: 1 } }
			)
			.sort({ order: 1 })
			.toArray();
	} catch (err) {
		console.error('[app layout] Failed to load projects:', err);
	}

	let trial = null;

	if (!user || user.role === 'admin' || user.role === 'lifetime') {
		return { allProjects, trial };
	}

	const createdDate = user.createdDate;

	if (!shouldShowTrialBanner(user.role, createdDate)) {
		console.error('[trial banner] missing createdDate');
		return { allProjects, trial };
	}

	let stats = emptyStats();

	try {
		stats = await loadTrialStats(client, user.id);
	} catch (err) {
		console.error('[trial banner] Failed to load trial stats:', err);
	}

	trial = trialSnapshot(createdDate, Date.now(), stats);

	return { allProjects, trial };
};
