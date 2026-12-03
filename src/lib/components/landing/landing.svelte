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
	import FaqList from '$lib/components/marketing/faq-list.svelte';
	import PublicFooter from '$lib/components/marketing/public-footer.svelte';
	import PriceComparison from '$lib/components/marketing/price-comparison.svelte';
	import DataPortability from '$lib/components/marketing/data-portability.svelte';
	import {
		HOME_PRICE_FEATURES,
		MCP_TOOL_DEFINITION_CHARS,
		MCP_TOOL_NAMES,
		SHARED_FAQS,
		TRIAL_CTA
	} from '$lib/marketing/copy';

	let { user = null }: { user?: any } = $props();

	let settingsOpen = $state(false);

	const toggleSettings = () => {
		settingsOpen = !settingsOpen;
	};

	const signedIn = $derived(Boolean(user));
	const primaryHref = $derived<'/app' | '/signup'>(signedIn ? '/app' : '/signup');
	const primaryLabel = $derived(signedIn ? 'Go to your board' : TRIAL_CTA);

	const pillars = [
		{
			title: 'Kanban without the Jira bloat',
			body: 'Four columns: Backlog, To Do, In Progress, Done. Drag cards, group work into projects, write rich-text notes. No sprints to configure, no workflows to administer, no per-seat pricing.'
		},
		{
			title: 'Diagrams live on the card',
			body: 'Open the full draw.io editor from any card description and sketch the architecture, flow or schema right next to the task. Your diagram is saved with the card, so context never gets lost in another tool.'
		},
		{
			title: 'A native MCP server for AI coding agents',
			body: 'Generate an API key, add one config block, and Claude Code can list, create, update, move and delete your cards, and read whole projects. Works with any MCP client that supports SSE and a Bearer header.'
		}
	];

	const steps = [
		{
			title: 'Connect once.',
			body: 'Settings → MCP API Keys → Generate. Paste one block into your MCP client.'
		},
		{
			title: 'Ask in plain English.',
			prompt:
				"Look at my BoardBuddy board. What's in In Progress, and what should I pick up next from To Do?",
			calls: 'list_columns → list_tasks (column: "In Progress", then "To Do").'
		},
		{
			title: 'Let the agent plan the work.',
			prompt:
				'Create a project card "Auth refactor" in Backlog, then add 5 tasks under it for the steps we just discussed.',
			calls: 'create_task (card_type: "project") → create_task ×5 with project_id.'
		},
		{
			title: 'Keep the board honest as you ship.',
			prompt: 'Move "Add refresh tokens" to Done and start "Rotate signing keys".',
			calls: 'move_tasks / update_task.'
		}
	];
</script>

<svelte:head>
	<title>BoardBuddy: Kanban + draw.io + MCP for AI-assisted developers</title>
	<meta
		name="description"
		content="A simple kanban board with built-in draw.io diagrams and an MCP server for Claude Code and other AI coding agents. 3-day free trial, no card. $30 one-time lifetime access."
	/>
</svelte:head>

<div class="wrapper">
	<nav class="navbar">
		<div class="nav-content">
			<a href="/" class="nav-logo">BoardBuddy</a>
			<div class="nav-links">
				{#if user}
					<a href="/docs" class="nav-link">Docs</a>
					<a href="/app" class="nav-link">Go to Board</a>
					<form method="POST" action="/signout" class="nav-signout-form">
						<Button
							type="submit"
							kind="outlined"
							variant="secondary"
							size="small"
							data-cy="sign-out"
							class="sign-out">Sign out</Button
						>
					</form>
					<Tooltip content="Account Settings" placement="bottom-end">
						<Link onclick={toggleSettings}>
							<Icon name="settings" size="large" />
						</Link>
					</Tooltip>
				{:else}
					<a href="/pricing" class="nav-link">Pricing</a>
					<a href="/docs" class="nav-link">Docs</a>
					<a href="/signin" class="nav-link">Login</a>
					<a href="/signup" class="nav-signup">Sign Up</a>
				{/if}
			</div>
		</div>
	</nav>

	<section class="hero">
		<div class="hero-bg-decoration"></div>
		<div class="hero-content">
			<p class="eyebrow">$30 once · No subscription</p>
			<h1 class="hero-title">The kanban board your AI coding agent can actually use.</h1>
			<p class="hero-description">
				BoardBuddy pairs a no-bloat kanban board with built-in draw.io diagrams and a native MCP
				server. Ask Claude Code to create, move and update your cards while you stay in your editor.
				Pay $30 once and keep it for life.
			</p>
			<div class="hero-buttons">
				<a href={primaryHref} class="cta-primary">{primaryLabel}</a>
				<a href="/docs" class="cta-outlined">See the MCP setup (60 seconds)</a>
			</div>
			<p class="micro-trust">
				No credit card to try · One-time $30 to keep · Built and supported by Benjamin Knox
			</p>
		</div>
	</section>

	<section class="features">
		<div class="features-inner">
			<div class="section-header">
				<h2 class="section-title">Everything a solo dev needs. Nothing a committee wants.</h2>
			</div>
			<div class="features-grid">
				{#each pillars as pillar, index (pillar.title)}
					<article class="feature-card">
						<span class="pillar-index">{index + 1}</span>
						<h3 class="feature-title">{pillar.title}</h3>
						<p class="feature-description">{pillar.body}</p>
						{#if index === 2}
							<p class="lean-line">
								Just 8 tools, under 1,000 tokens of tool definitions, so your agent's context stays
								free for your code.
							</p>
							<a href="/docs" class="text-link">
								Setup guides for Claude Code and Claude Desktop, plus setup for other MCP clients.
							</a>
						{/if}
					</article>
				{/each}
			</div>
		</div>
	</section>

	<section class="band">
		<div class="narrow">
			<h3>Small on purpose: 8 tools, under 1,000 tokens</h3>
			<p>
				BoardBuddy exposes eight: {MCP_TOOL_NAMES.join(', ')}. That's under 1,000 tokens of
				definitions, so your context window stays yours.
			</p>
			<p class="fine-print">
				Tool-definition size measured from the open-source repo ({MCP_TOOL_DEFINITION_CHARS.toLocaleString(
					'en-US'
				)} characters). The token figure is an estimate at about 4 characters per token, published here
				as under 1,000.
			</p>
		</div>
	</section>

	<section class="band alt">
		<div class="narrow security">
			<h3>Simple, honest security</h3>
			<p>
				BoardBuddy is served over HTTPS. Sign in with email, Google or Apple, and confirm your email
				before you use the app. Card payments go through Stripe, so we never see or store your card
				number. MCP API keys are created by you, shown once, and revocable any time.
			</p>
			<a href="/privacy" class="text-link">Privacy Policy</a>
		</div>
	</section>

	<section class="workflow">
		<div class="features-inner">
			<div class="section-header">
				<h2 class="section-title">From "what's next?" to "done" without leaving your editor</h2>
			</div>
			<ol class="steps">
				{#each steps as step, index (step.title)}
					<li>
						<span class="pillar-index">{index + 1}</span>
						<div>
							<h3>{step.title}</h3>
							{#if step.prompt}
								<blockquote>{step.prompt}</blockquote>
							{:else}
								<p>{step.body}</p>
							{/if}
							{#if step.calls}
								<p class="calls">Agent calls: {step.calls}</p>
							{/if}
						</div>
					</li>
				{/each}
			</ol>
			<p class="caption">Every change appears on your board in the browser.</p>
			<aside class="callout">
				Diagrams are stored inside card descriptions, so your agent can read a card's description
				and see its diagram's presence. BoardBuddy's MCP server doesn't create or edit diagrams yet.
			</aside>
		</div>
	</section>

	<section class="preview">
		<div class="preview-inner">
			<div class="section-header">
				<h2 class="section-title">See BoardBuddy in action</h2>
				<p class="section-subtitle">Four columns. Cards, projects, and diagrams on the card.</p>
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
					<img class="hero-light" src={screenshot} alt="BoardBuddy kanban board" />
					<img class="hero-dark" src={screenshotDark} alt="BoardBuddy kanban board" />
				</div>
			</div>
		</div>
	</section>

	<section class="pricing-block" id="pricing">
		<div class="narrow">
			<h2>One price. Pay once. Keep it.</h2>
			<article class="price-card">
				<h3>BoardBuddy Lifetime</h3>
				<p class="price"><span>$30</span> one-time</p>
				<ul>
					{#each HOME_PRICE_FEATURES as feature (feature)}
						<li>
							<Icon name="checkmark" size="large" />
							{feature}
						</li>
					{/each}
				</ul>
				<a href={primaryHref} class="cta-primary">{primaryLabel}</a>
				<p class="under-cta">No credit card to start. Love it? $30 once. No subscription, ever.</p>
			</article>
		</div>
	</section>

	<PriceComparison />

	<section class="founder">
		<div class="narrow">
			<h2>Built by one developer, for developers who work with AI</h2>
			<p>
				Hi, I'm Benjamin Knox. I built BoardBuddy because I wanted a board simple enough for a daily
				scrum and scriptable enough for my AI coding agent. It's a one-person product, so when you
				email me you get me. The code behind the app is public on GitHub.
			</p>
			<p class="founder-links">
				<a href="mailto:ben@knoxes.email">ben@knoxes.email</a>
				·
				<a href="https://knox.pro" target="_blank" rel="noopener noreferrer">knox.pro</a>
				·
				<a
					href="https://github.com/awenovations/boardbuddy"
					target="_blank"
					rel="noopener noreferrer">github.com/awenovations/boardbuddy</a
				>
			</p>
			<DataPortability />
		</div>
	</section>

	<section class="faq">
		<div class="features-inner">
			<div class="section-header">
				<h2 class="section-title">Questions</h2>
			</div>
			<FaqList items={SHARED_FAQS} />
		</div>
	</section>

	<section class="cta-section">
		<div class="cta-banner">
			<div class="cta-content">
				<h2 class="cta-title">Give your AI agent a board to work from.</h2>
				<p class="cta-subtitle">
					Start the 3-day trial in under a minute. No card. If it earns a spot in your workflow,
					it's $30 once, for life.
				</p>
				<div class="cta-buttons">
					<a href={primaryHref} class="cta-btn-white">{primaryLabel}</a>
					<a href="/docs" class="cta-text-link">Read the MCP docs</a>
				</div>
				<p class="cta-under">One-time $30 · No subscription · Secure checkout by Stripe</p>
			</div>
		</div>
	</section>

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

	:global(.sign-out) {
		margin-right: 0.071rem;
	}

	.nav-link {
		color: var(--aura-tertiary-60);
		padding: 0.5rem 1.25rem;
		border-radius: 0.5rem;
		font: var(--aura-default-regular);
		text-decoration: none;

		&:hover {
			color: var(--aura-secondary-40);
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

	.hero {
		position: relative;
		overflow: hidden;
		padding: 9rem 1.5rem 5rem;
	}

	.hero-bg-decoration {
		position: absolute;
		top: -50%;
		left: 50%;
		transform: translateX(-50%);
		width: 50rem;
		height: 50rem;
		border-radius: 50%;
		background: radial-gradient(circle, var(--aura-secondary-40) 0%, transparent 70%);
		opacity: 0.15;
		filter: blur(80px);
		pointer-events: none;
	}

	.hero-content,
	.section-header,
	.narrow,
	.caption,
	.callout {
		position: relative;
		max-width: 52rem;
		margin: 0 auto;
		text-align: center;
	}

	.eyebrow {
		font: var(--aura-default-semibold);
		color: var(--aura-secondary-40);
		margin-bottom: 1rem;
	}

	.hero-title,
	.section-title,
	.pricing-block h2,
	.founder h2 {
		font: var(--aura-display2);
		color: var(--aura-secondary-40);
		margin: 0 0 1rem;
		line-height: 1.2;
	}

	.hero-description,
	.feature-description,
	.lean-line,
	.band p,
	.security p,
	.founder p,
	.under-cta,
	.caption,
	.callout,
	.steps p {
		font: var(--aura-default-regular);
		color: var(--aura-tertiary-60);
		line-height: 1.6;
	}

	.hero-description {
		font-size: 1.125rem;
		margin-bottom: 2rem;
	}

	.hero-buttons,
	.cta-buttons {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.75rem;
	}

	.cta-primary,
	.cta-outlined,
	.cta-btn-white,
	.cta-text-link {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		text-align: center;
		box-sizing: border-box;
		max-width: 100%;
		white-space: normal;
		padding: 0.9rem 1.25rem;
		border-radius: 0.5rem;
		font: var(--aura-default-semibold);
		text-decoration: none;
		line-height: 1.3;
	}

	.cta-primary {
		background: var(--aura-tertiary-60);
		color: var(--aura-background);
	}

	.cta-outlined {
		border: 2px solid var(--aura-tertiary-60);
		color: var(--aura-tertiary-60);
	}

	.micro-trust {
		margin-top: 1.25rem;
		color: var(--aura-tertiary-50);
	}

	.features,
	.workflow,
	.faq,
	.founder,
	.pricing-block {
		padding: 4rem 1.5rem;
	}

	.features {
		background: var(--aura-container-background);
	}

	.features-inner {
		max-width: 80rem;
		margin: 0 auto;
	}

	.features-grid,
	.steps {
		display: grid;
		gap: 1.25rem;
	}

	.features-grid {
		grid-template-columns: repeat(3, 1fr);
	}

	.feature-card,
	.steps li,
	.price-card {
		background: var(--aura-container-background);
		border: 1px solid var(--aura-container-border-color);
		border-radius: 0.75rem;
		padding: 1.5rem;
		text-align: left;
	}

	.pillar-index {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 1.75rem;
		height: 1.75rem;
		border-radius: 50%;
		background: color-mix(in srgb, var(--aura-secondary-40) 15%, transparent);
		color: var(--aura-secondary-40);
		font: var(--aura-default-semibold);
		margin-bottom: 0.75rem;
	}

	.feature-title,
	.steps h3,
	.band h3,
	.security h3,
	.price-card h3 {
		font: var(--aura-h3);
		margin: 0 0 0.75rem;
		font-size: 1.25rem;
	}

	.text-link {
		color: var(--aura-link-color);
		display: inline-block;
		margin-top: 0.75rem;
	}

	.band {
		padding: 3rem 1.5rem;
	}

	.band.alt {
		background: var(--aura-container-background);
	}

	.fine-print {
		font-size: 0.85rem;
		color: var(--aura-tertiary-50);
	}

	.steps {
		list-style: none;
		padding: 0;
		margin: 0;
	}

	.steps li {
		display: flex;
		gap: 1rem;
	}

	blockquote {
		margin: 0;
		padding: 0.75rem 1rem;
		border-left: 3px solid var(--aura-secondary-40);
		background: var(--aura-background);
		line-height: 1.5;
	}

	.calls {
		margin-bottom: 0;
		font-size: 0.95rem;
	}

	.callout {
		margin-top: 1.5rem;
		padding: 1rem 1.25rem;
		border-radius: 0.75rem;
		background: color-mix(in srgb, var(--aura-secondary-40) 8%, transparent);
	}

	.preview {
		padding: 2rem 1.5rem 4rem;
	}

	.preview-inner {
		max-width: 80rem;
		margin: 0 auto;
	}

	.section-subtitle {
		color: var(--aura-tertiary-50);
		margin-bottom: 1.5rem;
	}

	.browser-mockup {
		background: var(--aura-container-background);
		border-radius: 0.75rem;
		border: 1px solid var(--aura-container-border-color);
		overflow: hidden;
		max-width: 72rem;
		margin: 0 auto;
	}

	.browser-chrome {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.75rem 1rem;
		background: var(--aura-tertiary-10);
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
		margin-left: 0.5rem;
		padding: 0.25rem 0.75rem;
		border-radius: 0.25rem;
		background: var(--aura-container-background);
		color: var(--aura-tertiary-50);
		font-size: 0.875rem;
	}

	.browser-content img {
		width: 100%;
	}

	.hero-dark {
		display: none;
	}

	@media (prefers-color-scheme: dark) {
		.hero-light {
			display: none;
		}
		.hero-dark {
			display: inline;
		}
	}

	.price-card {
		max-width: 36rem;
		margin: 0 auto;
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		gap: 1rem;

		ul {
			list-style: none;
			padding: 0;
			margin: 0;
			width: 100%;
			text-align: left;
			display: flex;
			flex-direction: column;
			gap: 0.75rem;
		}

		li {
			display: flex;
			align-items: center;
			gap: 0.75rem;
		}
	}

	.price span {
		font: var(--aura-display1);
		color: var(--aura-font-color);
	}

	.founder-links a,
	.under-cta {
		color: var(--aura-link-color);
	}

	.under-cta {
		color: var(--aura-tertiary-60);
		margin: 0;
	}

	.cta-section {
		padding: 2rem 1.5rem 4rem;
	}

	.cta-banner {
		max-width: 56rem;
		margin: 0 auto;
		padding: 2.5rem 1.5rem;
		border-radius: 1rem;
		background: linear-gradient(135deg, var(--aura-secondary-40), var(--aura-light-tertiary-60));
		color: white;
	}

	.cta-title {
		color: white;
		font: var(--aura-display2);
		margin: 0 0 0.75rem;
	}

	.cta-subtitle,
	.cta-under {
		color: rgba(255, 255, 255, 0.92);
		line-height: 1.5;
	}

	.cta-btn-white {
		background: white;
		color: var(--aura-secondary-40);
	}

	.cta-text-link {
		color: white;
		text-decoration: underline;
		background: transparent;
	}

	.landing-footer {
		background: var(--aura-light-tertiary-60);
		color: rgba(255, 255, 255, 0.88);
		padding: 1.5rem;
		font-size: 0.85rem;
	}

	@media (max-width: 800px) {
		.features-grid {
			grid-template-columns: 1fr;
		}

		.hero-title {
			font-size: 1.8rem;
		}
	}
</style>
