<script lang="ts">
	import { onMount } from 'svelte';
	import { formatTrialEnd, trialBannerMessage, type TrialSnapshot } from '$lib/trial';
	import { requestCreateCard } from '$lib/stores/create-card';

	let { trial, onConnectMcp }: { trial: TrialSnapshot; onConnectMcp: () => void } = $props();

	const message = $derived(trialBannerMessage(trial));
	let endedText = $state('');
	let modalOpen = $state(false);
	let dialogEl = $state<HTMLDialogElement | null>(null);
	let returnFocus: HTMLElement | null = null;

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

	$effect(() => {
		const el = dialogEl;
		if (!el) return;

		if (modalOpen && !el.open) {
			returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
			el.showModal();
		} else if (!modalOpen && el.open) {
			el.close();
		}
	});

	const dismissModal = () => {
		modalOpen = false;
	};

	const onDialogClose = () => {
		modalOpen = false;
		returnFocus?.focus();
	};

	const checklist = $derived([
		{ label: 'Create a card', done: trial.cardCount > 0 },
		{ label: 'Move a card', done: false },
		{ label: 'Add a draw.io diagram', done: trial.diagramCount > 0 },
		{ label: 'Connect MCP (optional)', done: trial.hasKey }
	]);

	const modalTitle = $derived(
		message.kind === 'day3' ? 'Your trial ends today' : 'Making BoardBuddy part of your workflow?'
	);
</script>

<div class="trial-banner" data-cy="trial-banner" data-trial-day={message.kind}>
	<p>{message.kind === 'ended' && endedText ? endedText : message.text}</p>

	<div class="actions">
		{#if message.kind === 'day1' || message.kind === 'day2-empty'}
			<button type="button" class="bb-cta" onclick={() => requestCreateCard()}>Create a card</button
			>
			<button type="button" class="quiet" onclick={() => requestCreateCard()}>
				Add a draw.io diagram
			</button>
			<button type="button" class="bb-link optional" onclick={onConnectMcp}>
				Connect MCP (optional)
			</button>
		{:else if message.kind === 'day2'}
			<a class="bb-cta" href="/pricing">See lifetime access</a>
		{:else}
			<a class="bb-cta" href="/paywall/pay">Unlock lifetime access</a>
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

<dialog
	bind:this={dialogEl}
	class="trial-modal"
	aria-modal="true"
	aria-labelledby="trial-modal-title"
	onclose={onDialogClose}
>
	<div class="modal-bar">
		<h2 id="trial-modal-title">{modalTitle}</h2>
		<button type="button" class="close" aria-label="Close" onclick={dismissModal}>Close</button>
	</div>
	{#if message.kind === 'day3'}
		<p>
			Everything you've built stays yours. Unlock lifetime access for a one-time $30 and keep your
			boards and diagrams, with no recurring charge.
		</p>
		<div class="actions">
			<a class="bb-cta" href="/paywall/pay">Unlock for $30</a>
			<button type="button" class="quiet" onclick={dismissModal}>Remind me later</button>
		</div>
	{:else}
		<p>
			Lifetime access is $30 once: unlimited cards and projects, and built-in draw.io diagrams. No
			subscription. Connecting an AI assistant is optional.
		</p>
		<div class="actions">
			<a class="bb-cta" href="/paywall/pay">Unlock for $30</a>
			<button type="button" class="quiet" onclick={dismissModal}>Keep trying</button>
		</div>
	{/if}
</dialog>

<style lang="scss">
	.trial-banner {
		box-sizing: border-box;
		border: 1px solid var(--aura-container-border-color);
		border-radius: 0.75rem;
		background: var(--aura-container-background);
		padding: 0.9rem 1rem;
		margin-bottom: 0.5rem;
	}

	p {
		margin: 0 0 0.75rem;
		line-height: 1.5;
		font-weight: 400;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.65rem 0.85rem;
		align-items: center;
	}

	.quiet,
	.close {
		background: transparent;
		border: none;
		color: var(--aura-informational-50);
		font: var(--aura-default-semibold);
		text-decoration: underline;
		text-underline-offset: 0.15em;
		cursor: pointer;
		padding: 0.35rem 0.15rem;
	}

	.optional {
		background: none;
		border: none;
		padding: 0.35rem 0.15rem;
		font: var(--aura-default-semibold);
		cursor: pointer;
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
		box-sizing: border-box;
		width: min(32rem, calc(100vw - 2rem));
		border: 1px solid var(--aura-container-border-color);
		border-radius: 0.75rem;
		padding: 1.1rem 1.15rem;
		background: var(--aura-container-background);
		color: var(--aura-font-color);
		box-shadow: 0 16px 40px rgba(0, 0, 0, 0.28);

		&::backdrop {
			background: rgba(0, 0, 0, 0.28);
		}

		h2 {
			font: var(--aura-h3);
			color: var(--aura-secondary-60);
			margin: 0;
		}
	}

	.modal-bar {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 1rem;
		margin-bottom: 0.5rem;
	}
</style>
