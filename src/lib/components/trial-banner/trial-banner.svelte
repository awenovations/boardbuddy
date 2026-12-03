<script lang="ts">
	import { onMount } from 'svelte';
	import { formatTrialEnd, trialBannerMessage, type TrialSnapshot } from '$lib/trial';
	import { requestCreateCard } from '$lib/stores/create-card';

	let { trial, onConnectMcp }: { trial: TrialSnapshot; onConnectMcp: () => void } = $props();

	const message = $derived(trialBannerMessage(trial));
	let endedText = $state('');
	let modalOpen = $state(false);

	onMount(() => {
		if (trial.past72h || trial.day > 3) {
			endedText = formatTrialEnd(trial.endsAt);
			return;
		}

		if (trial.day < 2) return;

		const key = `boardbuddy.trialModal.${trial.day}`;
		if (localStorage.getItem(key)) return;
		localStorage.setItem(key, 'shown');
		modalOpen = true;
	});

	const dismissModal = () => {
		modalOpen = false;
	};

	const checklist = $derived([
		{ label: 'Create a card', done: trial.cardCount > 0 },
		{ label: 'Add a draw.io diagram', done: trial.diagramCount > 0 },
		{ label: 'Generate an MCP API key', done: trial.hasKey },
		{ label: 'Ask your agent to list your board', done: trial.keyUsed }
	]);
</script>

<div class="trial-banner" data-cy="trial-banner" data-trial-day={message.kind}>
	<p>{message.kind === 'ended' && endedText ? endedText : message.text}</p>

	<div class="actions">
		{#if message.kind === 'day1'}
			<button type="button" onclick={() => requestCreateCard()}>Create a card</button>
			<button type="button" onclick={onConnectMcp}>Connect MCP</button>
			<button type="button" class="text" onclick={() => requestCreateCard()}>
				Add a draw.io diagram to a card
			</button>
		{:else if message.kind === 'day2-empty'}
			<a href="/docs">MCP setup guide</a>
		{:else if message.kind === 'day2'}
			<a href="/pricing">See lifetime access</a>
		{:else}
			<a href="/paywall/pay">Unlock lifetime access</a>
		{/if}
	</div>

	{#if message.kind === 'day1'}
		<ul class="checklist">
			{#each checklist as item (item.label)}
				<li class={{ done: item.done }}>{item.done ? '☑' : '☐'} {item.label}</li>
			{/each}
		</ul>
	{/if}
</div>

{#if modalOpen && (message.kind === 'day2' || message.kind === 'day2-empty')}
	<div class="trial-modal" role="dialog" aria-labelledby="trial-modal-title">
		<h2 id="trial-modal-title">Making BoardBuddy part of your workflow?</h2>
		<p>
			Lifetime access is $30 once: unlimited cards and projects, built-in draw.io diagrams, and the
			MCP server for your AI agent. No subscription.
		</p>
		<div class="actions">
			<a href="/paywall/pay">Unlock for $30</a>
			<button type="button" onclick={dismissModal}>Keep trying</button>
		</div>
	</div>
{:else if modalOpen && message.kind === 'day3'}
	<div class="trial-modal" role="dialog" aria-labelledby="trial-modal-title">
		<h2 id="trial-modal-title">Your trial ends today</h2>
		<p>
			Everything you've built stays yours. Unlock lifetime access for a one-time $30 and keep your
			boards, your diagrams and your MCP setup, with no recurring charge.
		</p>
		<div class="actions">
			<a href="/paywall/pay">Unlock for $30 (secure checkout by Stripe)</a>
			<button type="button" onclick={dismissModal}>Remind me later</button>
		</div>
	</div>
{/if}

<style lang="scss">
	.trial-banner,
	.trial-modal {
		box-sizing: border-box;
		border: 1px solid var(--aura-container-border-color);
		border-radius: 0.75rem;
		background: color-mix(in srgb, var(--aura-secondary-40) 12%, var(--aura-background));
		padding: 0.9rem 1rem;
	}

	.trial-banner {
		margin-bottom: 0.5rem;
	}

	p {
		margin: 0 0 0.75rem;
		line-height: 1.5;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		align-items: center;
	}

	button,
	a {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		text-align: center;
		border-radius: 0.5rem;
		padding: 0.45rem 0.8rem;
		text-decoration: none;
		font: var(--aura-default-semibold);
		line-height: 1.3;
		max-width: 100%;
		white-space: normal;
	}

	button {
		background: var(--aura-secondary-40);
		color: white;
		border: none;
		cursor: pointer;
	}

	a {
		background: var(--aura-secondary-40);
		color: white;
	}

	button.text {
		background: transparent;
		color: var(--aura-link-color);
		padding-left: 0.2rem;
	}

	.checklist {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 1rem;
		margin: 0.75rem 0 0;
		padding: 0;
		list-style: none;
		color: var(--aura-tertiary-60);
	}

	.done {
		color: var(--aura-font-color);
	}

	.trial-modal {
		position: fixed;
		top: 5.5rem;
		left: 50%;
		transform: translateX(-50%);
		width: min(32rem, calc(100vw - 2rem));
		z-index: 900;
		box-shadow: 0 12px 40px rgba(0, 0, 0, 0.18);

		h2 {
			font: var(--aura-h3);
			margin: 0 0 0.5rem;
		}
	}
</style>
