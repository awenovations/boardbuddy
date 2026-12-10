<script lang="ts">
	import { page } from '$app/state';
	import Container from '@awenovations/aura/container.svelte';
	import Icon from '@awenovations/aura/icon.svelte';
	import PublicFooter from '$lib/components/marketing/public-footer.svelte';
	import PublicNav from '$lib/components/marketing/public-nav.svelte';

	const user = $derived(page.data.user);
	const isMember = $derived(user?.role === 'lifetime' || user?.role === 'admin');
	const ctaHref = $derived<'/signup' | '/app' | '/paywall/pay'>(
		!user ? '/signup' : isMember ? '/app' : '/paywall/pay'
	);
	const ctaLabel = $derived(
		!user
			? 'Start 3-Day Free Trial'
			: isMember
				? 'Go to your board'
				: 'Unlock lifetime access: $30 once'
	);
	const reassurance = $derived(
		!user
			? 'Pay $30 once, only if you keep it. No subscription.'
			: isMember
				? 'You already have lifetime access.'
				: 'One-time payment · No subscription · Secure checkout by Stripe'
	);

	const features = [
		'Kanban board with drag & drop',
		'Built-in draw.io diagrams on cards',
		'Unlimited tasks and projects',
		'Works in your browser, no install',
		'Optional MCP for Claude Code, Cursor'
	] as const;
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
		<div class="pricing-intro">
			<h1>Simple kanban, diagrams built in.</h1>
			<p class="subhead">
				A drag-and-drop kanban board with the full draw.io editor on any card, yours for $30 once.
			</p>
		</div>

		<div class="plan-wrap">
			<Container variant="elevated" class="plan-card" clearPadding>
				<div class="plan-card-inner">
					<p class="plan-price">
						<span class="price-trial">3-day free trial · No credit card required</span>
						<span class="price-amount">$30</span>
						<span class="price-once">one-time · lifetime access</span>
					</p>
					<ul class="plan-features">
						{#each features as feature (feature)}
							<li>
								<span class="check" aria-hidden="true">
									<Icon name="checkmark" size="large" />
								</span>
								{feature}
							</li>
						{/each}
					</ul>
					<a href={ctaHref} class="bb-cta plan-cta">{ctaLabel}</a>
					<p class="reassurance">{reassurance}</p>
				</div>
			</Container>
		</div>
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
		max-width: 100%;
	}

	.pricing-main {
		flex: 1;
		padding: 7.5rem 1.5rem 4rem;
		width: 100%;
		max-width: 100%;
		box-sizing: border-box;
	}

	.pricing-intro {
		text-align: center;
		margin: 0 auto 32px;
		max-width: 40rem;

		h1 {
			font: var(--aura-display1);
			font-size: clamp(2.25rem, 3.1vw, 2.95rem);
			line-height: 1.05;
			letter-spacing: -0.04em;
			margin: 0 0 0.75rem;
			color: var(--aura-font-color);
			text-wrap: balance;
		}
	}

	.subhead {
		font-size: 1.125rem;
		line-height: 1.5;
		color: var(--aura-tertiary-60);
		max-width: 34rem;
		margin: 0 auto;
		text-wrap: balance;
	}

	.plan-wrap {
		display: flex;
		justify-content: center;
		max-width: 100%;
	}

	:global(div.aura-container.plan-card) {
		width: 100%;
		max-width: 416px;
		height: auto;
		box-sizing: border-box;
	}

	.plan-card-inner {
		padding: 32px 32px 28px;
		display: flex;
		flex-direction: column;
		align-items: center;
		box-sizing: border-box;
	}

	.plan-price {
		display: flex;
		flex-direction: column;
		align-items: center;
		margin: 0 0 24px;
		text-align: center;
	}

	.price-trial,
	.price-once,
	.reassurance {
		color: var(--aura-tertiary-60);
		margin: 0;
	}

	.price-trial {
		font-size: 14px;
		line-height: 1.25;
		margin-bottom: 8px;
	}

	.price-amount {
		font: var(--aura-display1);
		color: var(--aura-font-color);
		margin: 0 0 4px;
	}

	.price-once {
		font-size: 16px;
		line-height: 1.25;
	}

	.plan-features {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		width: max-content;
		max-width: 100%;
		gap: 12px;
		padding: 0;
		margin: 0 0 24px;
		list-style: none;
		text-align: left;

		li {
			font: var(--aura-default-regular);
			display: flex;
			align-items: center;
			gap: 12px;
		}
	}

	.check {
		display: inline-flex;
		flex: 0 0 20px;
		width: 20px;
		height: 20px;

		:global(.aura-icon.isLarge) {
			--icon-width: 20px;
			--icon-height: 20px;
			--icon-color: var(--aura-success-60);
			width: 20px;
			height: 20px;
		}

		:global(.aura-icon .icon) {
			-webkit-mask-size: contain;
			mask-size: contain;
		}
	}

	.plan-cta {
		width: 100%;
		box-sizing: border-box;
		margin: 0 0 12px;
	}

	.reassurance {
		font-size: 14px;
		line-height: 1.4;
		text-align: center;
	}

	.landing-footer {
		padding: 1.5rem;
		border-top: 1px solid var(--aura-container-border-color);
		color: var(--aura-tertiary-60);
		font-size: 0.85rem;
	}

	@media (prefers-color-scheme: dark) {
		.check :global(.aura-icon.isLarge) {
			--icon-color: var(--aura-success-50);
		}

		.plan-cta {
			border: 1px solid var(--aura-secondary-60);
		}
	}

	@media (max-width: 640px) {
		.pricing-main {
			padding: 6rem 1.25rem 3rem;
		}

		.pricing-intro {
			margin-bottom: 24px;

			h1 {
				font-size: 2.25rem;
			}
		}

		.subhead {
			font-size: 1rem;
			line-height: 1.5;
		}

		.plan-card-inner {
			padding: 24px 20px;
		}

		.price-amount {
			font-size: 48px;
		}

		.plan-cta {
			width: 100%;
			min-height: 48px;
		}
	}
</style>
