<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import Container from '@awenovations/aura/container.svelte';
	import Button from '@awenovations/aura/button.svelte';
	import Icon from '@awenovations/aura/icon.svelte';
	import FaqList from '$lib/components/marketing/faq-list.svelte';
	import PublicFooter from '$lib/components/marketing/public-footer.svelte';
	import PriceComparison from '$lib/components/marketing/price-comparison.svelte';
	import DataPortability from '$lib/components/marketing/data-portability.svelte';
	import { PRICING_FEATURES, REFUND_FAQ, SHARED_FAQS, TRIAL_CTA } from '$lib/marketing/copy';

	const user = $derived(page.data.user);
	const isMember = $derived(user?.role === 'lifetime' || user?.role === 'admin');
	const ctaHref = $derived<'/signup' | '/app' | '/paywall/pay'>(
		!user ? '/signup' : isMember ? '/app' : '/paywall/pay'
	);
	const ctaLabel = $derived(
		!user ? TRIAL_CTA : isMember ? 'Go to your board' : 'Unlock Lifetime Access — $30 once'
	);
	const trialNote = $derived(
		!user
			? '3-day free trial · No credit card required · $30 once if you keep it'
			: isMember
				? 'You already have lifetime access.'
				: 'One-time payment · No subscription · Secure checkout by Stripe'
	);

	const faqs = [...SHARED_FAQS, REFUND_FAQ];
</script>

<svelte:head>
	<title>BoardBuddy Pricing: $30 lifetime access</title>
	<meta
		name="description"
		content="Start free for 3 days, no card required. Keep BoardBuddy forever for $30, once. No subscription."
	/>
</svelte:head>

<div class="wrapper">
	<nav class="navbar">
		<div class="nav-content">
			<a href="/" class="nav-logo">BoardBuddy</a>
			<div class="nav-links">
				{#if user}
					<a href="/app" class="nav-link">Go to Board</a>
					<form method="POST" action="/signout" class="nav-signout-form">
						<button type="submit" class="nav-link">Sign out</button>
					</form>
				{:else}
					<span class="nav-link nav-link-current">Pricing</span>
					<a href="/docs" class="nav-link">Docs</a>
					<a href="/signin" class="nav-link">Login</a>
					<a href="/signup" class="nav-signup">Sign Up</a>
				{/if}
			</div>
		</div>
	</nav>

	<main class="pricing-main">
		<div class="pricing-hero">
			<h1 class="hero-title">BoardBuddy</h1>
			<p class="hero-subtitle">
				Start free for 3 days, no card required. Keep it forever for $30, once.
			</p>
		</div>

		<div class="pricing-grid">
			<Container variant="elevated" class="plan-card" clearPadding>
				<div class="plan-card-inner">
					<span class="plan-badge">Pay once, own forever</span>
					<h2 class="plan-name">BoardBuddy Lifetime</h2>
					<div class="plan-price">
						<span class="price-amount">$30</span>
						<span class="price-label">one-time. Not a subscription.</span>
					</div>
					<ul class="plan-features">
						{#each PRICING_FEATURES as feature (feature)}
							<li>
								<Icon name="checkmark" size="large" />
								{feature}
							</li>
						{/each}
					</ul>
					<Button variant="tertiary" fullWidth class="plan-cta" onclick={() => goto(ctaHref)}>
						{ctaLabel}
					</Button>
					<p class="trial-note">{trialNote}</p>
				</div>
			</Container>
		</div>

		<PriceComparison />
		<div class="portability-wrap">
			<DataPortability />
		</div>

		<section class="faq">
			<h2>Questions</h2>
			<FaqList items={faqs} />
		</section>
	</main>

	<footer class="landing-footer">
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

	.navbar {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		z-index: 50;
		background: color-mix(in srgb, var(--aura-background) 95%, transparent);
		backdrop-filter: blur(8px);
		border-bottom: 1px solid var(--aura-container-border-color);
	}

	.nav-content {
		max-width: 80rem;
		margin: 0 auto;
		padding: 1rem 1.5rem;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
		flex-wrap: wrap;
	}

	.nav-logo {
		font: var(--aura-h3);
		color: var(--aura-secondary-40);
		text-decoration: none;
	}

	.nav-links {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		flex-wrap: wrap;
	}

	.nav-signout-form {
		display: inline;
	}

	.nav-link {
		color: var(--aura-tertiary-60);
		padding: 0.5rem 1.25rem;
		border-radius: 0.5rem;
		font: var(--aura-default-regular);
		text-decoration: none;
		background: none;
		border: none;
		cursor: pointer;

		&:hover {
			color: var(--aura-secondary-40);
		}

		&.nav-link-current {
			color: var(--aura-secondary-40);
			font: var(--aura-default-semibold);
			cursor: default;
		}
	}

	.nav-signup {
		background: var(--aura-secondary-40);
		color: white;
		padding: 0.5rem 1.25rem;
		border-radius: 0.5rem;
		font: var(--aura-default-semibold);
		text-decoration: none;
	}

	.pricing-main {
		flex: 1;
		padding: 8rem 1.5rem 3rem;
		width: 100%;
		box-sizing: border-box;
	}

	.pricing-hero {
		text-align: center;
		margin: 0 auto 1.5rem;
		max-width: 46rem;
	}

	.hero-title {
		font: var(--aura-display1);
		color: var(--aura-secondary-40);
		margin: 0 0 0.75rem;
	}

	.hero-subtitle {
		font: var(--aura-default-regular);
		color: var(--aura-tertiary-60);
		font-size: 1.125rem;
		line-height: 1.5;
	}

	.pricing-grid {
		display: flex;
		justify-content: center;
		max-width: 80rem;
		margin: 0 auto;
	}

	:global(.plan-card) {
		max-width: 36rem;
		width: 100%;
	}

	.plan-card-inner {
		padding: 2.5rem 1.5rem;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1.5rem;
	}

	.plan-badge {
		background: var(--aura-secondary-40);
		color: white;
		border-radius: 999px;
		padding: 0.25rem 0.75rem;
		font: var(--aura-default-semibold);
		font-size: 0.8rem;
	}

	.plan-name {
		font: var(--aura-h3);
		color: var(--aura-font-color);
		margin: 0;
	}

	.plan-price {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		flex-wrap: wrap;
		justify-content: center;

		.price-amount {
			font: var(--aura-display1);
			color: var(--aura-font-color);
		}

		.price-label {
			font: var(--aura-default-regular);
			color: var(--aura-tertiary-60);
		}
	}

	.plan-features {
		display: flex;
		flex-direction: column;
		width: 100%;
		gap: 1rem;
		padding: 0;
		margin: 0;
		list-style: none;

		li {
			font: var(--aura-default-regular);
			display: flex;
			align-items: center;
			gap: 1rem;

			& :global(.aura-icon .icon) {
				background: var(--aura-success-40) !important;
			}
		}
	}

	:global(button.aura-button.plan-cta) {
		width: 100%;
		max-width: 100%;
		height: auto;
		white-space: normal;
	}

	:global(button.aura-button.plan-cta .content) {
		white-space: normal;
		text-align: center;
		line-height: 1.3;
	}

	.trial-note {
		font: var(--aura-default-regular);
		color: var(--aura-tertiary-60);
		text-align: center;
		font-size: 0.875rem;
		margin: 0;
		line-height: 1.5;
	}

	.portability-wrap {
		max-width: 46rem;
		margin: 0 auto 2rem;
		padding: 0 1.5rem;
	}

	.faq {
		max-width: 80rem;
		margin: 0 auto;
		padding: 1rem 1.5rem 3rem;

		h2 {
			text-align: center;
			font: var(--aura-display2);
			color: var(--aura-secondary-40);
			margin-bottom: 1.5rem;
		}
	}

	.landing-footer {
		padding: 1.5rem;
		border-top: 1px solid var(--aura-container-border-color);
		color: var(--aura-tertiary-60);
		font-size: 0.85rem;
	}
</style>
