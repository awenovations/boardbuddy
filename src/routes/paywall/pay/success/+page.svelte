<script lang="ts">
	import Icon from '@awenovations/aura/icon.svelte';
	import Link from '@awenovations/aura/link.svelte';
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

		<h3>You're in. BoardBuddy is yours for life.</h3>

		<p>
			Payment received. Your boards, diagrams and MCP API keys are unlocked, and there's nothing to
			renew. Receipt is on its way to your email.
		</p>

		<Link href="/app">&rarr; Go to your boards</Link>
		<Link href="/docs">&rarr; Connect your AI agent</Link>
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

		h3,
		p {
			margin: 0;
			line-height: 1.45;
		}

		& :global(.aura-icon .icon) {
			background: var(--aura-success-40) !important;
		}
	}
</style>
