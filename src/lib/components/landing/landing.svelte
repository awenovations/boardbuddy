<script lang="ts">
	import Link from '@awenovations/aura/link.svelte';
	import Icon from '@awenovations/aura/icon.svelte';
	import Button from '@awenovations/aura/button.svelte';
	import Panel from '@awenovations/aura/panel.svelte';
	import Tooltip from '@awenovations/aura/tooltip.svelte';
	import screenshot from '$lib/assets/screenshot.svg';
	import screenshotDark from '$lib/assets/screenshot-dark.svg';
	import PersonalInfo from '$lib/components/settings/personal-info/personal-info.svelte';
	import DeleteAccount from '$lib/components/settings/delete-account/delete-account.svelte';
	import AccountManagement from '$lib/components/settings/account-management/account-management.svelte';
	import PublicFooter from '$lib/components/marketing/public-footer.svelte';
	import PublicNav from '$lib/components/marketing/public-nav.svelte';
	import HeroPreview from '$lib/components/marketing/hero-preview.svelte';

	let { user = null }: { user?: any } = $props();

	let settingsOpen = $state(false);

	const toggleSettings = () => {
		settingsOpen = !settingsOpen;
	};

	const signedIn = $derived(Boolean(user));
	const primaryHref = $derived<'/app' | '/signup'>(signedIn ? '/app' : '/signup');
	const primaryLabel = $derived(signedIn ? 'Go to your board' : 'Start 3-Day Free Trial');
</script>

<svelte:head>
	<title>BoardBuddy: a simple kanban board with draw.io diagrams</title>
	<meta
		name="description"
		content="A lightweight kanban board with built-in draw.io diagrams. 3-day free trial, no card required. $30 once, yours for life."
	/>
</svelte:head>

<div class="wrapper">
	<a class="skip" href="#content">Skip to content</a>
	<PublicNav current="home" {user}>
		{#snippet settings()}
			<Tooltip content="Account Settings" placement="bottom-end">
				<Link onclick={toggleSettings}>
					<Icon name="settings" size="large" />
				</Link>
			</Tooltip>
		{/snippet}
	</PublicNav>

	<main id="content">
		<section class="hero">
			<div class="hero-grid">
				<div class="hero-copy">
					<p class="eyebrow">$30 once · 3-day free trial · No card required</p>
					<h1 class="hero-title">
						<span>Simple kanban,</span>
						<span>with <em>draw.io</em></span>
						<span>diagrams built in.</span>
					</h1>
					<p class="hero-description">
						Four columns, drag and drop, and the full draw.io editor on any card. Try BoardBuddy
						free for 3 days.
					</p>
					<div class="hero-buttons">
						<a href={primaryHref} class="bb-cta">{primaryLabel}</a>
						<a href="/pricing" class="hero-secondary">See pricing ($30 once)</a>
					</div>
					<p class="micro-trust">No credit card required · Pay $30 once after trial</p>
				</div>
				<HeroPreview />
			</div>
		</section>

		<section class="features">
			<div class="features-inner">
				<div class="section-header">
					<h2 class="section-title">A simple board for daily work</h2>
					<p class="section-subtitle">Kanban, diagrams on the card, and a price you pay once.</p>
				</div>

				<div class="features-grid">
					<article class="feature-card">
						<div class="feature-icon">
							<svg
								xmlns="http://www.w3.org/2000/svg"
								width="24"
								height="24"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
								stroke-linecap="round"
								stroke-linejoin="round"
								><rect width="7" height="7" x="3" y="3" rx="1" /><rect
									width="7"
									height="7"
									x="14"
									y="3"
									rx="1"
								/><rect width="7" height="7" x="14" y="14" rx="1" /><rect
									width="7"
									height="7"
									x="3"
									y="14"
									rx="1"
								/></svg
							>
						</div>
						<h3 class="feature-title">Kanban without the Jira bloat</h3>
						<p class="feature-description">
							Four columns: Backlog, To Do, In Progress, Done. Drag cards and group work into
							projects. No sprints to configure and no per-seat price.
						</p>
					</article>

					<article class="feature-card">
						<div class="feature-icon">
							<svg
								xmlns="http://www.w3.org/2000/svg"
								width="24"
								height="24"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
								stroke-linecap="round"
								stroke-linejoin="round"
								><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg
							>
						</div>
						<h3 class="feature-title">draw.io diagrams on any card</h3>
						<p class="feature-description">
							Open the full draw.io editor from a card and sketch the flow next to the task. The
							diagram is saved with the card.
						</p>
					</article>

					<article class="feature-card">
						<div class="feature-icon">
							<svg
								xmlns="http://www.w3.org/2000/svg"
								width="24"
								height="24"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
								stroke-linecap="round"
								stroke-linejoin="round"
								><line x1="12" x2="12" y1="2" y2="22" /><path
									d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"
								/></svg
							>
						</div>
						<h3 class="feature-title">$30 once, for life</h3>
						<p class="feature-description">
							Start a 3-day trial with no card. If the board earns a spot in your day, $30 unlocks
							it for as long as BoardBuddy is offered. No subscription.
						</p>
					</article>

					<article class="feature-card">
						<div class="feature-icon">
							<svg
								xmlns="http://www.w3.org/2000/svg"
								width="24"
								height="24"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
								stroke-linecap="round"
								stroke-linejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" /></svg
							>
						</div>
						<h3 class="feature-title">Fast in the browser, with dark mode</h3>
						<p class="feature-description">
							Open the board and move cards. Light and dark follow your system, so the same board
							stays readable at night.
						</p>
					</article>

					<article class="feature-card">
						<div class="feature-icon">
							<svg
								xmlns="http://www.w3.org/2000/svg"
								width="24"
								height="24"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
								stroke-linecap="round"
								stroke-linejoin="round"
								><rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path
									d="M7 11V7a5 5 0 0 1 10 0v4"
								/></svg
							>
						</div>
						<h3 class="feature-title">Honest security</h3>
						<p class="feature-description">
							BoardBuddy is served over HTTPS, so traffic is encrypted in transit. Sign in with
							email, Google, or Apple. Card payments go through Stripe.
						</p>
					</article>

					<article class="feature-card">
						<div class="feature-icon">
							<svg
								xmlns="http://www.w3.org/2000/svg"
								width="24"
								height="24"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
								stroke-linecap="round"
								stroke-linejoin="round"
								><rect width="18" height="10" x="3" y="11" rx="2" /><circle
									cx="12"
									cy="5"
									r="2"
								/><path d="M12 7v4" /><line x1="8" x2="8" y1="16" y2="16" /><line
									x1="16"
									x2="16"
									y1="16"
									y2="16"
								/></svg
							>
						</div>
						<h3 class="feature-title">Optional AI assistant</h3>
						<p class="feature-description">
							An MCP server can list, create, update, and move cards from Claude Code, Cursor, or
							Claude Desktop. The board works fully without it.
						</p>
					</article>
				</div>
			</div>
		</section>

		<section class="preview">
			<div class="preview-inner">
				<div class="section-header">
					<h2 class="section-title">See BoardBuddy in action</h2>
					<p class="section-subtitle">The four-column board, large enough to read the cards.</p>
				</div>

				<div class="browser-mockup">
					<div class="browser-chrome">
						<div class="browser-dots">
							<span class="dot dot-red"></span>
							<span class="dot dot-yellow"></span>
							<span class="dot dot-green"></span>
						</div>
						<div class="browser-url">boardbuddy.cloud/app</div>
					</div>
					<div class="browser-content">
						<img
							class="hero-light"
							src={screenshot}
							width="1028"
							height="748"
							alt="BoardBuddy kanban board"
						/>
						<img
							class="hero-dark"
							src={screenshotDark}
							width="1028"
							height="748"
							alt="BoardBuddy kanban board in dark mode"
						/>
					</div>
				</div>

				<div class="preview-blur-left"></div>
				<div class="preview-blur-right"></div>
			</div>
		</section>

		<section class="cta-section">
			<div class="cta-banner">
				<div class="cta-bg-pattern">
					<div class="cta-bg-circle cta-bg-circle-top"></div>
					<div class="cta-bg-circle cta-bg-circle-bottom"></div>
				</div>
				<div class="cta-content">
					<h2 class="cta-title">Ready for a simpler board?</h2>
					<p class="cta-subtitle">
						Start the 3-day trial. If you keep it, it's $30 once, for life.
					</p>
					<div class="cta-benefits">
						<div class="benefit">
							<svg
								xmlns="http://www.w3.org/2000/svg"
								width="20"
								height="20"
								viewBox="0 0 24 24"
								fill="none"
								stroke="#28c840"
								stroke-width="2"
								stroke-linecap="round"
								stroke-linejoin="round"
								><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><path d="m9 11 3 3L22 4" /></svg
							>
							<span>No credit card required</span>
						</div>
						<div class="benefit">
							<svg
								xmlns="http://www.w3.org/2000/svg"
								width="20"
								height="20"
								viewBox="0 0 24 24"
								fill="none"
								stroke="#28c840"
								stroke-width="2"
								stroke-linecap="round"
								stroke-linejoin="round"
								><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><path d="m9 11 3 3L22 4" /></svg
							>
							<span>Ready in a minute</span>
						</div>
						<div class="benefit">
							<svg
								xmlns="http://www.w3.org/2000/svg"
								width="20"
								height="20"
								viewBox="0 0 24 24"
								fill="none"
								stroke="#28c840"
								stroke-width="2"
								stroke-linecap="round"
								stroke-linejoin="round"
								><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><path d="m9 11 3 3L22 4" /></svg
							>
							<span>$30 once, for life</span>
						</div>
					</div>
					<div class="cta-buttons">
						<a href={primaryHref} class="cta-btn-white">
							{primaryLabel}
							<svg
								xmlns="http://www.w3.org/2000/svg"
								width="20"
								height="20"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
								stroke-linecap="round"
								stroke-linejoin="round"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg
							>
						</a>
						<a href="/pricing" class="cta-btn-outline">View Pricing</a>
					</div>
				</div>
			</div>
		</section>
	</main>

	<footer class="landing-footer">
		<PublicFooter />
	</footer>
</div>

{#if user}
	<Panel width="19vw" open={settingsOpen} class="settings-panel">
		<div class="settings-wrapper">
			<h2>
				Settings
				<Button size="small" onclick={toggleSettings}>Close</Button>
			</h2>
			<PersonalInfo {user} />
			<AccountManagement {user} />
			<DeleteAccount {user} />
		</div>
	</Panel>
{/if}

<style lang="scss">
	.wrapper {
		background: var(--aura-background);
	}

	.skip {
		position: absolute;
		left: 0.75rem;
		top: 0.75rem;
		z-index: 80;
		transform: translateY(-200%);
		background: var(--aura-secondary-40);
		color: white;
		padding: 0.55rem 0.8rem;
		border-radius: 0.4rem;
		text-decoration: none;

		&:focus {
			transform: none;
		}
	}

	:global(.settings-panel) {
		z-index: 1000;
		max-width: 25.714rem;
	}

	.settings-wrapper {
		padding: 1.5rem;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 1rem;
		width: var(--width);
		white-space: normal;

		:global(.aura-button .content) {
			justify-content: center;
		}

		h2 {
			display: flex;
			justify-content: space-between;
		}
	}

	.hero {
		--hero-ink: var(--aura-font-color);
		--hero-muted: var(--aura-tertiary-60);
		--hero-soft: var(--aura-tertiary-50);
		--hero-faint: var(--aura-tertiary-50);
		--hero-panel: var(--aura-container-background);
		--hero-bar: var(--aura-tertiary-10);
		--hero-canvas: var(--aura-background);
		--hero-line: var(--aura-container-border-color);
		--hero-blue: var(--aura-secondary-60);
		--hero-blue-soft: color-mix(in srgb, var(--aura-secondary-60) 18%, transparent);
		--hero-dot: color-mix(in srgb, var(--aura-font-color) 16%, transparent);
		--hero-shadow: color-mix(in srgb, var(--aura-erie-black) 16%, transparent);
		position: relative;
		overflow: hidden;
		padding: 6.5rem 1.5rem 3.25rem;
		background:
			radial-gradient(
				ellipse 62% 58% at 78% 36%,
				color-mix(in srgb, var(--aura-light-secondary-60) 24%, transparent),
				transparent 68%
			),
			linear-gradient(to bottom, transparent 62%, var(--aura-background) 100%),
			var(--aura-background);
		color: var(--hero-ink);

		&::before {
			content: '';
			position: absolute;
			inset: 0;
			background-image: radial-gradient(var(--hero-dot) 0.7px, transparent 0.75px);
			background-size: 18px 18px;
			mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.55), transparent 92%);
			pointer-events: none;
		}
	}

	.hero-grid {
		position: relative;
		z-index: 1;
		max-width: 76rem;
		margin: 0 auto;
		display: grid;
		grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
		gap: 2.25rem;
		align-items: center;
	}

	.hero-copy {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		text-align: left;
	}

	.eyebrow {
		display: inline-flex;
		align-items: center;
		width: fit-content;
		margin: 0 0 1rem;
		padding: 0.38rem 0.8rem;
		border-radius: 999px;
		border: 1px solid color-mix(in srgb, var(--hero-blue) 35%, transparent);
		background: var(--hero-panel);
		color: var(--hero-blue);
		font: var(--aura-default-semibold);
		font-size: 0.82rem;
		letter-spacing: 0.01em;
	}

	.hero-title {
		display: flex;
		flex-direction: column;
		margin: 0 0 0.9rem;
		color: var(--hero-ink);
		font: var(--aura-display1);
		font-size: clamp(2.15rem, 3.1vw, 2.95rem);
		letter-spacing: -0.04em;
		line-height: 1.05;

		span {
			display: block;
		}

		em {
			font-style: normal;
			color: var(--hero-blue);
		}
	}

	.hero-description {
		max-width: 36rem;
		margin: 0 0 1.35rem;
		color: var(--hero-muted);
		font-size: 1.2rem;
		font-weight: 400;
		line-height: 1.55;
	}

	.hero-buttons {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-start;
		gap: 0.75rem;
	}

	.hero-secondary {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		max-width: 100%;
		padding: 0.85rem 1.2rem;
		border-radius: 0.7rem;
		font: var(--aura-default-semibold);
		text-decoration: none;
		line-height: 1.2;
		background: var(--hero-panel);
		color: var(--hero-ink);
		border: 1px solid var(--hero-line);

		&:hover {
			border-color: var(--hero-blue);
			color: var(--hero-blue);
		}
	}

	.micro-trust {
		margin: 0.85rem 0 0;
		color: var(--hero-soft);
		font-size: 0.92rem;
	}

	.cta-buttons {
		display: flex;
		justify-content: center;
		gap: 1rem;
		flex-wrap: wrap;
	}

	.features {
		padding: 6rem 1.5rem;
		background: var(--aura-container-background);
	}

	.features-inner {
		max-width: 80rem;
		margin: 0 auto;
	}

	.section-header {
		text-align: center;
		margin-bottom: 4rem;
	}

	.section-title {
		font: var(--aura-display2);
		color: var(--aura-secondary-40);
		margin: 0 0 1rem;
	}

	.section-subtitle {
		font: var(--aura-default-regular);
		color: var(--aura-tertiary-50);
		font-size: 1.125rem;
		margin: 0;
	}

	.features-grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 2rem;
	}

	.feature-card {
		background: var(--aura-container-background);
		padding: 2rem;
		border-radius: var(--aura-container-border-radius);
		border: 1px solid var(--aura-container-border-color);
		transition: all 0.3s;

		&:hover {
			border-color: var(--aura-secondary-40);
			box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08);
		}

		&:hover .feature-icon {
			background: var(--aura-secondary-40);
			color: white;
		}
	}

	.feature-icon {
		display: inline-flex;
		padding: 0.75rem;
		border-radius: 0.5rem;
		background: color-mix(in srgb, var(--aura-secondary-40) 10%, transparent);
		color: var(--aura-secondary-40);
		margin-bottom: 1rem;
		transition: all 0.3s;
	}

	.feature-title {
		font: var(--aura-h3);
		color: var(--aura-tertiary-70);
		margin: 0 0 0.75rem;
		font-size: 1.25rem;
	}

	.feature-description {
		font: var(--aura-default-regular);
		color: var(--aura-tertiary-50);
		line-height: 1.6;
		margin: 0;
	}

	.preview {
		padding: 6rem 1.5rem;
		background: var(--aura-background);
		overflow: hidden;
	}

	.preview-inner {
		max-width: 80rem;
		margin: 0 auto;
		position: relative;
	}

	.browser-mockup {
		background: var(--aura-container-background);
		border-radius: 0.75rem;
		box-shadow: 0 25px 50px rgba(0, 0, 0, 0.15);
		overflow: hidden;
		border: 1px solid var(--aura-container-border-color);
		max-width: 72rem;
		margin: 0 auto;
	}

	.browser-chrome {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		background: var(--aura-tertiary-10);
		padding: 0.75rem 1rem;
		border-bottom: 1px solid var(--aura-container-border-color);
	}

	.browser-dots {
		display: flex;
		gap: 0.5rem;
	}

	.dot {
		width: 0.75rem;
		height: 0.75rem;
		border-radius: 50%;
	}

	.dot-red {
		background: #ff5f57;
	}
	.dot-yellow {
		background: #febc2e;
	}
	.dot-green {
		background: #28c840;
	}

	.browser-url {
		flex: 1;
		margin: 0 1rem;
		background: var(--aura-container-background);
		border-radius: 0.25rem;
		padding: 0.25rem 0.75rem;
		font: var(--aura-default-regular);
		color: var(--aura-tertiary-50);
		font-size: 0.875rem;
	}

	.browser-content {
		background: var(--aura-background);

		img {
			display: block;
			width: 100%;
			height: auto;
		}

		.hero-dark {
			display: none;
		}

		@media (prefers-color-scheme: dark) {
			.hero-light {
				display: none;
			}
			.hero-dark {
				display: block;
			}
		}
	}

	.preview-blur-left,
	.preview-blur-right {
		position: absolute;
		width: 16rem;
		height: 16rem;
		border-radius: 50%;
		background: radial-gradient(circle, var(--aura-secondary-40) 0%, transparent 70%);
		opacity: 0.15;
		filter: blur(60px);
		pointer-events: none;
		z-index: -1;
	}

	.preview-blur-left {
		top: -2rem;
		left: -2rem;
	}

	.preview-blur-right {
		bottom: -2rem;
		right: -2rem;
	}

	.cta-section {
		padding: 6rem 1.5rem;
		background: var(--aura-container-background);
	}

	.cta-banner {
		max-width: 56rem;
		margin: 0 auto;
		background: linear-gradient(135deg, var(--aura-secondary-40), var(--aura-light-tertiary-60));
		border-radius: 1rem;
		padding: 3rem;
		overflow: hidden;
		position: relative;
		box-shadow: 0 25px 50px rgba(0, 0, 0, 0.15);
	}

	.cta-bg-pattern {
		position: absolute;
		inset: 0;
		opacity: 0.1;
	}

	.cta-bg-circle {
		position: absolute;
		width: 16rem;
		height: 16rem;
		background: white;
		border-radius: 50%;
		filter: blur(60px);
	}

	.cta-bg-circle-top {
		top: 0;
		left: 0;
	}

	.cta-bg-circle-bottom {
		bottom: 0;
		right: 0;
	}

	.cta-content {
		position: relative;
		z-index: 1;
		text-align: center;
	}

	.cta-title {
		font: var(--aura-display2);
		color: white;
		margin: 0 0 1rem;
	}

	.cta-subtitle {
		font: var(--aura-default-regular);
		color: rgba(255, 255, 255, 0.9);
		font-size: 1.125rem;
		margin: 0 0 2rem;
	}

	.cta-benefits {
		display: flex;
		justify-content: center;
		gap: 1.5rem;
		margin-bottom: 2.5rem;
		flex-wrap: wrap;
	}

	.benefit {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		color: white;
		font: var(--aura-default-regular);
	}

	.cta-btn-white {
		display: inline-flex;
		align-items: center;
		gap: 0.75rem;
		background: white;
		color: var(--aura-secondary-40);
		padding: 1rem 2.5rem;
		border-radius: 0.5rem;
		font: var(--aura-default-semibold);
		font-size: 1.125rem;
		text-decoration: none;
		transition: all 0.2s;
		box-shadow: 0 4px 14px rgba(0, 0, 0, 0.15);

		&:hover {
			transform: scale(1.05);
		}

		svg {
			transition: transform 0.2s;
		}

		&:hover svg {
			transform: translateX(4px);
		}
	}

	.cta-btn-outline {
		display: inline-flex;
		align-items: center;
		border: 2px solid white;
		color: white;
		padding: 1rem 2.5rem;
		border-radius: 0.5rem;
		font: var(--aura-default-semibold);
		font-size: 1.125rem;
		text-decoration: none;
		transition: all 0.2s;

		&:hover {
			background: white;
			color: var(--aura-secondary-40);
		}
	}

	.landing-footer {
		background: var(--aura-light-tertiary-60);
		color: rgba(255, 255, 255, 0.88);
		display: flex;
		justify-content: center;
		align-items: center;
		min-height: 8rem;
		padding: 1.5rem;
		box-sizing: border-box;
		font-size: 0.85rem;
	}

	@media (max-width: 800px) {
		.features-grid {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 980px) {
		.hero-grid {
			grid-template-columns: 1fr;
		}

		.hero-copy {
			align-items: center;
			text-align: center;
		}

		.hero-buttons {
			justify-content: center;
		}
	}

	@media (max-width: 768px) {
		.hero {
			padding: 5.5rem 0.9rem 2.5rem;
		}

		.hero-title {
			font-size: 2rem;
		}

		.hero-description {
			margin-bottom: 0.9rem;
		}

		.hero-buttons,
		.cta-benefits {
			flex-direction: column;
			align-items: center;
			width: 100%;
		}

		.bb-cta,
		.hero-secondary,
		.cta-btn-white,
		.cta-btn-outline {
			width: 100%;
			justify-content: center;
			box-sizing: border-box;
		}

		.cta-banner {
			padding: 2rem 1.25rem;
		}
	}
</style>
