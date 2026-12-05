<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';

	type Current = 'home' | 'pricing' | 'docs' | 'privacy' | 'terms';

	let {
		current,
		user = undefined,
		settings
	}: {
		current: Current;
		user?: { role?: string } | null;
		settings?: Snippet;
	} = $props();

	const account = $derived(user !== undefined ? user : page.data.user);
</script>

<nav class="navbar" aria-label="Primary">
	<div class="nav-content">
		<a href="/" class="nav-logo" aria-current={current === 'home' ? 'page' : undefined}
			>BoardBuddy</a
		>
		<div class="nav-links">
			{#if account}
				<a href="/docs" class="nav-link" aria-current={current === 'docs' ? 'page' : undefined}
					>Docs</a
				>
				<a href="/app" class="nav-link">Go to Board</a>
				<form method="POST" action="/signout">
					<button type="submit" class="nav-link" data-cy="sign-out">Sign out</button>
				</form>
				{#if settings}
					{@render settings()}
				{/if}
			{:else}
				<a
					href="/pricing"
					class="nav-link"
					aria-current={current === 'pricing' ? 'page' : undefined}>Pricing</a
				>
				<a href="/docs" class="nav-link" aria-current={current === 'docs' ? 'page' : undefined}
					>Docs</a
				>
				<a href="/signin" class="nav-link">Login</a>
				<a href="/signup" class="nav-signup">Sign Up</a>
			{/if}
		</div>
	</div>
</nav>

<style lang="scss">
	.navbar {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		z-index: 50;
		width: 100%;
		box-sizing: border-box;
		background: color-mix(in srgb, var(--aura-background) 95%, transparent);
		backdrop-filter: blur(8px);
		border-bottom: 1px solid var(--aura-container-border-color);
	}

	.nav-content {
		box-sizing: border-box;
		width: 100%;
		max-width: 80rem;
		margin: 0 auto;
		padding: 0.85rem 1.25rem;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem 1rem;
		flex-wrap: wrap;
	}

	.nav-logo {
		flex-shrink: 0;
		font: var(--aura-h3);
		color: var(--aura-secondary-60);
		text-decoration: none;
	}

	.nav-links {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 0.35rem 0.5rem;
		flex: 1 1 auto;
		min-width: 0;
		flex-wrap: wrap;
	}

	form {
		display: inline;
		margin: 0;
	}

	.nav-link {
		color: var(--aura-tertiary-60);
		padding: 0.45rem 0.85rem;
		border-radius: 0.5rem;
		font: var(--aura-default-regular);
		text-decoration: none;
		background: none;
		border: none;
		cursor: pointer;

		&:hover {
			color: var(--aura-secondary-60);
		}

		&[aria-current='page'] {
			color: var(--aura-secondary-60);
			font: var(--aura-default-semibold);
		}
	}

	.nav-signup {
		background: var(--aura-light-secondary-60);
		color: var(--aura-white-smoke);
		padding: 0.5rem 0.95rem;
		border-radius: 0.5rem;
		font: var(--aura-default-semibold);
		text-decoration: none;
		white-space: nowrap;

		&:hover {
			color: var(--aura-white-smoke);
		}
	}

	@media (max-width: 640px) {
		.nav-content {
			padding: 0.65rem 0.85rem;
		}

		.nav-logo {
			font-size: 1.15rem;
		}

		.nav-link,
		.nav-signup {
			padding: 0.4rem 0.55rem;
		}
	}
</style>
