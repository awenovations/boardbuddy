<script lang="ts">
	import type { Snippet } from 'svelte';
	import PublicFooter from './public-footer.svelte';
	import PublicNav from './public-nav.svelte';

	let {
		title,
		description,
		current = 'home',
		children
	}: {
		title: string;
		description: string;
		current?: 'home' | 'pricing' | 'docs' | 'privacy' | 'terms';
		children: Snippet;
	} = $props();
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
</svelte:head>

<div class="wrapper">
	<PublicNav {current} />

	<main>
		{@render children()}
	</main>

	<footer class="shell-footer">
		<PublicFooter />
	</footer>
</div>

<style lang="scss">
	.wrapper {
		min-height: 100vh;
		display: flex;
		flex-direction: column;
		background: var(--aura-background);
	}

	main {
		flex: 1;
	}

	.shell-footer {
		padding: 1.5rem;
		border-top: 1px solid var(--aura-container-border-color);
		color: var(--aura-tertiary-60);
		font-size: 0.85rem;
	}
</style>
