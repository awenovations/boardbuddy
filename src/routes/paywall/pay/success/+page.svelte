<script lang="ts">
	import Icon from '@awenovations/aura/icon.svelte';
	import Container from '@awenovations/aura/container.svelte';
</script>

<svelte:head>
	<title>BoardBuddy is yours for life</title>
	<meta
		name="description"
		content="Payment received. Your BoardBuddy boards, diagrams and MCP API keys are unlocked. Nothing to renew."
	/>
</svelte:head>

<Container class="dialog" kind="filled" variant="elevated" clearPadding>
	<div class="content-wrapper">
		<Icon name="checkmark" size="large" />

		<h1>You're in. BoardBuddy is yours for life.</h1>

		<p>
			Payment received. Your boards, diagrams and MCP API keys are unlocked, and there's nothing to
			renew. Receipt is on its way to your email.
		</p>

		<a class="bb-cta" href="/app">Go to your boards</a>
		<a class="bb-link optional" href="/docs">Connect your AI agent (optional)</a>
	</div>
</Container>

<style lang="scss">
	:global(.dialog) {
		margin: 0 auto;
		max-width: calc(100vw - 2rem);
	}

	.content-wrapper {
		box-sizing: border-box;
		padding: 2.5rem 1.5rem;
		width: min(25.643rem, calc(100vw - 2rem));
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		gap: 1.25rem;
		text-align: center;

		h1,
		p {
			margin: 0;
			line-height: 1.45;
		}

		h1 {
			font: var(--aura-h3);
			color: var(--aura-secondary-60);
		}

		.optional {
			font-size: 0.9rem;
		}

		& :global(.aura-icon .icon) {
			background: var(--aura-success-40) !important;
		}
	}
</style>
