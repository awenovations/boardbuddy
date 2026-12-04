<script lang="ts">
	import { page } from '$app/state';
	import Container from '@awenovations/aura/container.svelte';
	import Icon from '@awenovations/aura/icon.svelte';
	import FaqList from '$lib/components/marketing/faq-list.svelte';
	import PublicFooter from '$lib/components/marketing/public-footer.svelte';
	import PublicNav from '$lib/components/marketing/public-nav.svelte';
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
	<PublicNav current="pricing" {user} />

	<main class="pricing-main">
		<div class="pricing-hero">
			<h1 class="hero-title">$30 once. Keep it for life.</h1>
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
					<a href={ctaHref} class="bb-cta plan-cta">{ctaLabel}</a>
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
		color: var(--aura-secondary-60);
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
		background: var(--aura-light-secondary-60);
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

	.plan-cta {
		width: 100%;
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
			color: var(--aura-secondary-60);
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
