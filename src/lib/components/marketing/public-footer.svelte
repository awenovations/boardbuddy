<script lang="ts">
	let { current = '' }: { current?: string } = $props();

	const year = new Date().getFullYear();

	const links = [
		{ href: '/pricing', label: 'Pricing' },
		{ href: '/docs', label: 'Docs' },
		{ href: '/privacy', label: 'Privacy' },
		{ href: '/terms', label: 'Terms' }
	];
</script>

<p class="public-footer">
	<span>&copy; {year} BoardBuddy</span>
	<span aria-hidden="true">·</span>
	<span>Built by Benjamin Knox</span>
	{#each links as link (link.href)}
		<span aria-hidden="true">·</span>
		<a href={link.href} aria-current={current === link.href ? 'page' : undefined}>{link.label}</a>
	{/each}
	<span aria-hidden="true">·</span>
	<a href="mailto:ben@knoxes.email">ben@knoxes.email</a>
	<span aria-hidden="true">·</span>
	<a href="https://knox.pro" target="_blank" rel="noopener noreferrer">knox.pro</a>
	<span aria-hidden="true">·</span>
	<a href="https://github.com/awenovations/boardbuddy" target="_blank" rel="noopener noreferrer"
		>GitHub</a
	>
</p>

<style lang="scss">
	.public-footer {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		align-items: center;
		gap: 0.35rem 0.45rem;
		margin: 0;
		text-align: center;
		line-height: 1.5;
	}

	a {
		color: var(--aura-informational-50);
		text-decoration: underline;
		text-underline-offset: 0.15em;

		&:hover {
			opacity: 0.85;
		}
	}

	a[aria-current='page'] {
		font-weight: 600;
	}
</style>
