<script lang="ts">
	import Icon from '@awenovations/aura/icon.svelte';
	import Container from '@awenovations/aura/container.svelte';
	import { PAYWALL_FEATURES } from '$lib/marketing/copy';
</script>

<svelte:head>
	<title>Unlock BoardBuddy lifetime access</title>
	<meta
		name="description"
		content="Your trial has ended. Unlock BoardBuddy for life for $30 once. Your boards and diagrams are saved. No subscription."
	/>
</svelte:head>

<Container variant="elevated" class="paywall-container" clearPadding>
	<div class="paywall-wrapper">
		<h1 class="paywall-header">Your trial has ended. Unlock BoardBuddy for life, $30 once.</h1>
		<p class="paywall-sub">
			Your boards and diagrams are saved. One payment unlocks everything, with no subscription.
		</p>

		<ul class="value-proposition">
			{#each PAYWALL_FEATURES as feature (feature)}
				<li>
					<Icon name="checkmark" size="large" />
					{feature}
				</li>
			{/each}
		</ul>

		<a class="bb-cta" href="/paywall/pay">Unlock lifetime access — $30</a>
		<p class="checkout-note">Secure checkout by Stripe.</p>
		<p class="legal-links">
			<a class="bb-link" href="/terms#refunds">Refund policy</a>
			·
			<a class="bb-link" href="/terms">Terms</a>
			·
			<a class="bb-link" href="/privacy">Privacy</a>
		</p>
		<a href="/" class="bb-link">&larr; Back to website</a>
	</div>
</Container>

<style lang="scss">
	:global(.paywall-container) {
		margin: 0 auto;
		box-sizing: border-box;
		position: relative;
		z-index: 20;
		max-width: calc(100vw - 2rem);
	}

	.paywall-header {
		color: var(--aura-secondary-60);
	}

	.paywall-wrapper {
		box-sizing: border-box;
		width: min(40rem, calc(100vw - 2rem));
		padding: 2rem 1.25rem;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1.25rem;
		text-align: center;

		.paywall-header {
			margin: 0;
			line-height: 1.35;
			font-size: clamp(1.35rem, 4vw, 1.75rem);
		}

		.paywall-sub,
		.checkout-note,
		.legal-links {
			margin: 0;
			line-height: 1.5;
			max-width: 36rem;
		}

		ul.value-proposition {
			display: flex;
			flex-direction: column;
			width: fit-content;
			max-width: 100%;
			gap: 0.85rem;
			padding: 0;
			margin: 0;
			text-align: left;

			li {
				font: var(--aura-default-regular);
				display: flex;
				align-items: flex-start;
				gap: 0.75rem;

				& :global(.aura-icon .icon) {
					background: var(--aura-success-40) !important;
				}
			}
		}
	}
</style>
