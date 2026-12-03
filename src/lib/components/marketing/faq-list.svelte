<script lang="ts">
	import type { FaqItem } from '$lib/marketing/copy';

	let { items }: { items: FaqItem[] } = $props();
</script>

<div class="faq-list">
	{#each items as item (item.q)}
		<details>
			<summary>{item.q}</summary>
			<p>
				{item.a}
				{#if item.linkHref && item.linkLabel}
					<a href={item.linkHref}>{item.linkLabel}</a>
				{/if}
			</p>
		</details>
	{/each}
</div>

<style lang="scss">
	.faq-list {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		max-width: 46rem;
		margin: 0 auto;
		text-align: left;
	}

	details {
		border: 1px solid var(--aura-container-border-color);
		border-radius: 0.75rem;
		background: var(--aura-container-background);
		padding: 0.9rem 1.1rem;
	}

	summary {
		cursor: pointer;
		font: var(--aura-default-semibold);
		color: var(--aura-font-color);
	}

	p {
		margin: 0.75rem 0 0;
		font: var(--aura-default-regular);
		color: var(--aura-tertiary-60);
		line-height: 1.6;
	}

	a {
		color: var(--aura-informational-50);
		margin-left: 0.35rem;
	}
</style>
