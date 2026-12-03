/** 72 hours. Matches `subDays(new Date(), 3)` when the server timezone is UTC. */
export const TRIAL_MS = 3 * 24 * 60 * 60 * 1000;

export const TRIAL_ENDED_FALLBACK =
	'Last day of your free trial. Keep your boards, diagrams and MCP API keys forever for $30, once. No subscription.';

export type TrialStats = {
	cardCount: number;
	diagramCount: number;
	hasKey: boolean;
	keyUsed: boolean;
};

export type TrialSnapshot = TrialStats & {
	day: number;
	endsAt: number;
	past72h: boolean;
};

export type TrialBannerKind = 'day1' | 'day2' | 'day2-empty' | 'day3' | 'ended';

export const shouldShowTrialBanner = (
	role: string | null | undefined,
	createdDate: unknown
): createdDate is number => {
	if (role === 'admin' || role === 'lifetime') return false;
	return typeof createdDate === 'number' && Number.isFinite(createdDate);
};

export const trialSnapshot = (
	createdDate: number,
	now: number,
	stats: TrialStats
): TrialSnapshot => {
	const endsAt = createdDate + TRIAL_MS;
	const day = Math.floor((now - createdDate) / 86_400_000) + 1;

	return {
		day: day < 1 ? 1 : day,
		endsAt,
		past72h: now >= endsAt,
		...stats
	};
};

export const trialBannerMessage = (
	trial: TrialSnapshot
): { kind: TrialBannerKind; text: string } => {
	if (trial.past72h || trial.day > 3) {
		return { kind: 'ended', text: TRIAL_ENDED_FALLBACK };
	}

	if (trial.day <= 1) {
		return {
			kind: 'day1',
			text: 'Welcome to BoardBuddy. You have 3 days free, no card needed. Two quick wins: create your first board, then connect your AI agent.'
		};
	}

	if (trial.day === 2) {
		if (trial.cardCount <= 0) {
			return {
				kind: 'day2-empty',
				text: "Day 2 of 3. Try asking your AI agent to create a project card for what you're working on. Setup takes about a minute."
			};
		}

		const cards = `${trial.cardCount} ${trial.cardCount === 1 ? 'card' : 'cards'}`;
		const diagrams =
			trial.diagramCount > 0
				? `, ${trial.diagramCount} ${trial.diagramCount === 1 ? 'diagram' : 'diagrams'}`
				: '';
		const connected = trial.keyUsed ? ', and your agent is connected' : '';

		return {
			kind: 'day2',
			text: `Day 2 of 3. You have ${cards}${diagrams}${connected}. Keep it all for $30, once.`
		};
	}

	return {
		kind: 'day3',
		text: 'Last day of your free trial. Keep your boards, diagrams and MCP API keys forever for $30, once. No subscription.'
	};
};

/** Local date and time, including the time-zone name. Pass a zone in tests. */
export const formatTrialEnd = (endsAt: number, locale?: string, timeZone?: string): string => {
	const date = new Date(endsAt);
	const datePart = new Intl.DateTimeFormat(locale, {
		year: 'numeric',
		month: 'long',
		day: 'numeric',
		timeZone
	}).format(date);
	const timePart = new Intl.DateTimeFormat(locale, {
		hour: 'numeric',
		minute: '2-digit',
		timeZone,
		timeZoneName: 'short'
	}).format(date);

	return `Your trial ends ${datePart} at ${timePart}.`;
};
