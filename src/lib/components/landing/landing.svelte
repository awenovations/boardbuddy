<script lang="ts">
	import Link from '@awenovations/aura/link.svelte';
	import Icon from '@awenovations/aura/icon.svelte';
	import Button from '@awenovations/aura/button.svelte';
	import Panel from '@awenovations/aura/panel.svelte';
	import Tooltip from '@awenovations/aura/tooltip.svelte';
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
	const heroLabel = $derived(signedIn ? 'Go to your board' : 'Start 3-Day Free Trial');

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
			title: '$30 once, yours for life',
			body: 'Start a 3-day trial with no card. If the board earns a spot in your day, $30 unlocks it for as long as BoardBuddy is offered. No subscription.'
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
	<title>BoardBuddy: a simple kanban board with draw.io diagrams</title>
	<meta
		name="description"
		content="A lightweight kanban board with built-in draw.io diagrams. 3-day free trial, no card required. $30 once, yours for life."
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
		<div class="hero-grid">
			<div class="hero-copy">
				<p class="eyebrow">$30 once · 3-day free trial · No card required</p>
				<h1 class="hero-title">
					<span>Simple kanban,</span>
					<span>with <em>draw.io</em></span>
					<span>diagrams built in.</span>
				</h1>
				<p class="hero-description">
					Four columns, drag and drop, and the full draw.io editor on any card. Try BoardBuddy free
					for 3 days.
				</p>
				<div class="hero-buttons">
					<a href={primaryHref} class="hero-cta">{heroLabel}</a>
					<a href="#pricing" class="hero-secondary">See pricing ($30 once)</a>
				</div>
				<p class="micro-trust">No credit card required · Pay $30 once after trial</p>
			</div>

			<figure class="stage">
				<div class="window">
					<div class="window-bar">
						<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>
						<span class="window-url">boardbuddy.cloud/app</span>
					</div>
					<div class="window-body">
						<div class="mini-board">
							<div class="mini-col">
								<h3>Backlog <span>2</span></h3>
								<article><strong>Landing copy</strong><small>Note</small></article>
								<article><strong>Pricing page</strong><small>Task</small></article>
							</div>
							<div class="mini-col">
								<h3>To Do <span>1</span></h3>
								<article><strong>Trial banner</strong><small>Task</small></article>
							</div>
							<div class="mini-col active">
								<h3>In Progress <span>1</span></h3>
								<article class="selected">
									<strong>Auth flow</strong><small>Diagram</small>
								</article>
							</div>
							<div class="mini-col">
								<h3>Done <span>1</span></h3>
								<article><strong>Signup</strong><small>Done</small></article>
							</div>
						</div>
						<div class="drawer">
							<p class="drawer-kicker"><span>In Progress</span> · <span>draw.io</span></p>
							<h3>Auth flow</h3>
							<svg viewBox="0 0 280 188" role="img" aria-label="Auth flow drawn in draw.io">
								<defs>
									<marker
										id="flow-arrow"
										viewBox="0 0 10 10"
										refX="8"
										refY="5"
										markerWidth="6"
										markerHeight="6"
										orient="auto-start-reverse"
									>
										<path d="M 0 1.2 L 8 5 L 0 8.8 z" fill="#2447c5" />
									</marker>
								</defs>
								<rect x="90" y="8" width="100" height="34" rx="8" />
								<text x="140" y="30">Browser</text>
								<line x1="140" y1="42" x2="140" y2="62" marker-end="url(#flow-arrow)" />
								<rect x="90" y="64" width="100" height="34" rx="8" />
								<text x="140" y="86">API</text>
								<line x1="90" y1="81" x2="62" y2="128" marker-end="url(#flow-arrow)" />
								<line x1="190" y1="81" x2="218" y2="128" marker-end="url(#flow-arrow)" />
								<rect x="8" y="130" width="96" height="34" rx="8" />
								<text x="56" y="152">Session</text>
								<rect x="176" y="130" width="96" height="34" rx="8" />
								<text x="224" y="152">Mongo</text>
							</svg>
						</div>
					</div>
				</div>
				<figcaption>Kanban columns, with a draw.io diagram saved on the card.</figcaption>
			</figure>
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
					</article>
				{/each}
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

	<section class="workflow" id="mcp">
		<div class="features-inner">
			<div class="section-header">
				<h2 class="section-title">Works with your AI coding assistants via MCP</h2>
				<p class="section-subtitle">
					BoardBuddy includes a built-in MCP server for Claude Code, Cursor, and Claude Desktop.
					Generate an API key, add one config block, and your assistant can list, create, update,
					move, and delete cards.
				</p>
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
			<p class="fine-print">
				Eight tools ({MCP_TOOL_NAMES.join(', ')}), under 1,000 tokens of definitions ({MCP_TOOL_DEFINITION_CHARS.toLocaleString(
					'en-US'
				)} characters in the open-source repo).
			</p>
			<aside class="callout">
				Diagrams are stored inside card descriptions, so an assistant can read a card and see that a
				diagram is there. BoardBuddy's MCP server does not create or edit diagrams.
			</aside>
			<a href="/docs" class="text-link">Setup guides for Claude Code and Claude Desktop</a>
		</div>
	</section>

	<section class="band alt">
		<div class="narrow security">
			<h3>Simple, honest security</h3>
			<p>
				BoardBuddy is served over HTTPS. Sign in with email, Google or Apple, and confirm your email
				before you use the app. Card payments go through Stripe, so we never see or store your card
				number. API keys you create are shown once and can be revoked any time.
			</p>
			<a href="/privacy" class="text-link">Privacy Policy</a>
		</div>
	</section>

	<section class="founder">
		<div class="narrow">
			<h2>Built by one developer, for a simpler daily board</h2>
			<p>
				Hi, I'm Benjamin Knox. I built BoardBuddy because I wanted a board simple enough for a daily
				scrum, with diagrams that stay next to the work. It's a one-person product, so when you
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
				<h2 class="cta-title">A board simple enough to keep.</h2>
				<p class="cta-subtitle">
					Start the 3-day trial in under a minute. No card. If it earns a spot in your day, it's $30
					once, for life.
				</p>
				<div class="cta-buttons">
					<a href={primaryHref} class="cta-btn-white">{primaryLabel}</a>
					<a href="#pricing" class="cta-text-link">See lifetime access</a>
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
		padding: 6.5rem 1.5rem 3.25rem;
		background:
			radial-gradient(ellipse 62% 58% at 78% 42%, rgba(49, 87, 214, 0.2), transparent 62%),
			radial-gradient(ellipse 42% 36% at 12% 88%, rgba(99, 102, 241, 0.12), transparent 58%),
			#f5f8fc;

		&::before {
			content: '';
			position: absolute;
			inset: 0;
			background-image: radial-gradient(rgba(15, 23, 42, 0.16) 0.7px, transparent 0.75px);
			background-size: 18px 18px;
			mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.55), transparent 90%);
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
		display: inline-flex;
		align-items: center;
		width: fit-content;
		margin: 0 0 1rem;
		padding: 0.38rem 0.8rem;
		border-radius: 999px;
		border: 1px solid rgba(36, 71, 197, 0.18);
		background: #fff;
		color: #2447c5;
		font: var(--aura-default-semibold);
		font-size: 0.82rem;
		letter-spacing: 0.01em;
		box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
	}

	.hero-title {
		display: flex;
		flex-direction: column;
		margin: 0 0 0.9rem;
		color: #0f172a;
		font: var(--aura-display1);
		font-size: clamp(2.15rem, 3.1vw, 2.95rem);
		letter-spacing: -0.04em;
		line-height: 1.05;

		span {
			display: block;
			white-space: nowrap;
		}

		em {
			font-style: normal;
			color: #2447c5;
		}
	}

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
		max-width: 34rem;
		margin: 0 0 1.35rem;
		color: #334155;
		font-size: 1.05rem;
	}

	.hero-buttons,
	.cta-buttons {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.75rem;
	}

	.hero-buttons {
		justify-content: flex-start;
	}

	.hero-cta,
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
	}

	.hero-cta {
		background: #2447c5;
		color: #fff;
		box-shadow: 0 10px 24px rgba(36, 71, 197, 0.28);
		transition:
			transform 0.16s ease,
			box-shadow 0.16s ease;

		&:hover {
			transform: translateY(-2px);
			box-shadow: 0 14px 28px rgba(36, 71, 197, 0.34);
			color: #fff;
		}
	}

	.hero-secondary {
		background: #fff;
		color: #0f172a;
		border: 1px solid rgba(15, 23, 42, 0.12);

		&:hover {
			border-color: #2447c5;
			color: #2447c5;
		}
	}

	.cta-primary,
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

	.micro-trust {
		margin: 0.85rem 0 0;
		color: #475569;
		font-size: 0.92rem;
	}

	.stage {
		margin: 0;
	}

	.window {
		background: #fff;
		border: 1px solid rgba(15, 23, 42, 0.08);
		border-radius: 1rem;
		box-shadow:
			0 24px 60px rgba(15, 23, 42, 0.12),
			0 2px 8px rgba(15, 23, 42, 0.05);
		overflow: hidden;
	}

	.window-bar {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		padding: 0.65rem 0.8rem;
		background: #eef2f7;
		border-bottom: 1px solid rgba(15, 23, 42, 0.06);
	}

	.dots {
		display: flex;
		gap: 0.35rem;

		i {
			width: 0.55rem;
			height: 0.55rem;
			border-radius: 50%;
			background: #cbd5e1;

			&:first-child {
				background: #ff5f57;
			}
			&:nth-child(2) {
				background: #febc2e;
			}
			&:nth-child(3) {
				background: #28c840;
			}
		}
	}

	.window-url {
		flex: 1;
		padding: 0.2rem 0.6rem;
		border-radius: 0.4rem;
		background: #fff;
		color: #64748b;
		font-size: 0.75rem;
	}

	.window-body {
		display: grid;
		grid-template-columns: 1.2fr 0.8fr;
		min-height: 19rem;
		background: #f8fafc;
	}

	.mini-board {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 0.4rem;
		padding: 0.7rem;
	}

	.mini-col {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;

		h3 {
			display: flex;
			justify-content: space-between;
			margin: 0;
			color: #334155;
			font-size: 0.68rem;
			letter-spacing: 0.02em;
			text-transform: uppercase;

			span {
				color: #64748b;
			}
		}

		article {
			padding: 0.45rem 0.5rem;
			border: 1px solid rgba(15, 23, 42, 0.08);
			border-radius: 0.45rem;
			background: #fff;

			strong,
			small {
				display: block;
			}

			strong {
				color: #0f172a;
				font-size: 0.78rem;
				font-weight: 600;
			}

			small {
				margin-top: 0.15rem;
				color: #64748b;
				font-size: 0.68rem;
			}
		}
	}

	.selected {
		border-color: #2447c5 !important;
		box-shadow: 0 0 0 2px rgba(36, 71, 197, 0.15);
	}

	.drawer {
		margin: 0.7rem 0.7rem 0.7rem 0;
		padding: 0.75rem 0.7rem 0.4rem;
		border: 1px solid rgba(36, 71, 197, 0.16);
		border-radius: 0.7rem;
		background: #fff;

		h3 {
			margin: 0 0 0.35rem;
			color: #0f172a;
			font-size: 0.95rem;
		}
	}

	.drawer-kicker {
		margin: 0 0 0.2rem;
		color: #2447c5;
		font-size: 0.68rem;
		font-weight: 600;
		letter-spacing: 0.04em;
		text-transform: uppercase;

		span {
			white-space: nowrap;
		}
	}

	.drawer svg {
		display: block;
		width: 100%;
		height: auto;

		rect {
			fill: #eef2ff;
			stroke: #2447c5;
			stroke-width: 1.4;
		}

		line {
			stroke: #2447c5;
			stroke-width: 1.4;
		}

		text {
			fill: #0f172a;
			font-size: 12px;
			font-weight: 600;
			text-anchor: middle;
		}
	}

	.stage figcaption {
		margin-top: 0.55rem;
		color: #64748b;
		font-size: 0.78rem;
		text-align: center;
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

	.section-subtitle {
		color: var(--aura-tertiary-50);
		margin-bottom: 1.5rem;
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

		.drawer {
			margin: 0 0.7rem 0.7rem;
		}
	}

	@media (max-width: 640px) {
		.nav-content {
			padding: 0.7rem 0.85rem;
		}

		.nav-links {
			gap: 0.25rem;
		}

		.nav-link,
		.nav-signup {
			padding: 0.4rem 0.55rem;
		}

		.hero {
			padding: 5.1rem 0.9rem 2rem;
		}

		.hero-title {
			font-size: 2rem;
		}

		.hero-description {
			margin-bottom: 0.9rem;
		}

		.hero-buttons {
			flex-direction: column;
			width: 100%;
		}

		.hero-cta,
		.hero-secondary {
			width: 100%;
		}

		.window-body {
			grid-template-columns: 1fr;
		}

		.mini-board {
			grid-template-columns: repeat(4, minmax(0, 1fr));
			gap: 0.3rem;
			padding: 0.5rem;
		}

		.mini-col h3 {
			font-size: 0.52rem;
			letter-spacing: 0;
		}

		.mini-col article + article {
			display: none;
		}

		.mini-col article strong {
			font-size: 0.68rem;
		}

		.drawer {
			margin: 0 0.5rem 0.5rem;
			padding-bottom: 0.2rem;
		}

		.drawer svg {
			height: 148px;
		}
	}

	@media (max-width: 800px) {
		.features-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
