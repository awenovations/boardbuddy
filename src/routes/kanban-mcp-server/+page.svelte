<script lang="ts">
	import { page } from '$app/state';
	import screenshot from '$lib/assets/screenshot.svg';
	import screenshotDark from '$lib/assets/screenshot-dark.svg';

	const user = $derived(page.data.user);
	let activeClient = $state<'claude' | 'cursor' | 'desktop'>('claude');

	const title = 'Kanban MCP Server for Claude Code & Cursor | BoardBuddy';
	const description =
		'A hosted kanban board with a built-in MCP server. Let Claude Code or Cursor create, move and update tasks. $30 one-time, 3-day free trial, no card.';
	const canonical = 'https://boardbuddy.cloud/kanban-mcp-server';
	const ogTitle = 'Kanban MCP Server for Claude Code & Cursor';
	const ogDescription =
		'Give your AI coding agent a real task board. Hosted MCP server, drag-and-drop kanban, built-in draw.io diagrams. $30 once.';
	const ogImage = 'https://boardbuddy.cloud/og-image.png';

	let copiedId = $state<string | null>(null);
	let copyTimer: ReturnType<typeof setTimeout> | undefined;

	function markCopied(id: string) {
		copiedId = id;
		clearTimeout(copyTimer);
		copyTimer = setTimeout(() => {
			if (copiedId === id) copiedId = null;
		}, 2000);
	}

	function copyWithTextarea(text: string) {
		const area = document.createElement('textarea');
		area.value = text;
		area.setAttribute('readonly', '');
		area.style.position = 'fixed';
		area.style.left = '-9999px';
		document.body.appendChild(area);
		area.select();
		const ok = document.execCommand('copy');
		area.remove();
		if (!ok) throw new Error('copy failed');
	}

	async function copySnippet(id: string, code: string) {
		try {
			if (navigator.clipboard?.writeText) {
				await navigator.clipboard.writeText(code);
			} else {
				copyWithTextarea(code);
			}
			markCopied(id);
		} catch {
			try {
				copyWithTextarea(code);
				markCopied(id);
			} catch {
				copiedId = null;
			}
		}
	}

	const claudeCodeJson = `{
  "mcpServers": {
    "boardbuddy": {
      "type": "sse",
      "url": "https://boardbuddy.cloud/mcp/sse",
      "headers": {
        "Authorization": "Bearer YOUR_API_KEY_HERE"
      }
    }
  }
}`;

	const claudeCodeCli = `export BOARDBUDDY_API_KEY="YOUR_API_KEY_HERE"
claude mcp add --transport sse boardbuddy https://boardbuddy.cloud/mcp/sse \\
  --header "Authorization: Bearer $BOARDBUDDY_API_KEY"`;

	const cursorJson = `{
  "mcpServers": {
    "boardbuddy": {
      "url": "https://boardbuddy.cloud/mcp/sse",
      "headers": {
        "Authorization": "Bearer YOUR_API_KEY_HERE"
      }
    }
  }
}`;

	const claudeDesktopJson = `{
  "mcpServers": {
    "boardbuddy": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://boardbuddy.cloud/mcp/sse",
        "--header",
        "Authorization:Bearer YOUR_API_KEY_HERE"
      ]
    }
  }
}`;

	const planPrompt = `Use the boardbuddy MCP server. Call list_columns first.
Create a project card "Add Stripe webhooks" in Backlog, then break it into
5 tasks under that project, each with a one-line acceptance criterion in the description.`;

	const planProjectCall = `{ "name": "create_task",
  "arguments": {
    "title": "Add Stripe webhooks",
    "column": "Backlog",
    "card_type": "project"
  } }`;

	const planTaskCall = `{ "name": "create_task",
  "arguments": {
    "title": "Verify webhook signature",
    "description": "Reject requests with an invalid Stripe-Signature header (400).",
    "column": "Backlog",
    "type": "feature",
    "project_id": "<id returned by the project card>"
  } }`;

	const workPrompt = `Pick the first task in "To Do" for the Stripe webhooks project.
Move it to In Progress, implement it, then move it to Done and add a
short note to its description of what changed and which files.`;

	const workMoveCall = `{ "name": "move_tasks",
  "arguments": {
    "tasks": [ { "_id": "<task id>", "column": "In Progress", "order": 0 } ]
  } }`;

	const workUpdateCall = `{ "name": "update_task",
  "arguments": {
    "id": "<task id>",
    "description": "Done: added verifyStripeSignature() in src/lib/server/stripe.ts, 3 tests."
  } }`;

	const resumePrompt = `List my in-progress and to-do tasks and tell me where we left off.`;

	const resumeCall = `{ "name": "list_tasks", "arguments": { "column": "In Progress" } }`;

	const rulesSnippet = `## Task tracking (BoardBuddy MCP)
- At the start of a session, call \`list_columns\`, then \`list_tasks\` for "In Progress" and "To Do".
- Before coding, move the task you're working on to "In Progress" with \`move_tasks\`.
- When finished, move it to "Done" and append a one-line summary with \`update_task\`.
- Never call \`delete_task\` unless I explicitly ask.`;

	const tools = [
		{
			name: 'list_columns',
			does: 'Returns the exact column names: Backlog, To Do, In Progress, Done.'
		},
		{
			name: 'list_tasks',
			does: 'Lists your tasks; filter by project, column, or root-level only.'
		},
		{
			name: 'create_task',
			does: 'Creates a task or a project card in a column.'
		},
		{
			name: 'update_task',
			does: 'Updates any field on a task (title, description, assignee, type, column, order).'
		},
		{
			name: 'move_tasks',
			does: 'Moves one or many tasks to a column and reorders them in a single call.'
		},
		{
			name: 'delete_task',
			does: 'Deletes a task. Blocked when the card is a project that still has children.'
		},
		{
			name: 'get_project',
			does: 'Returns a project card plus all of its child tasks.'
		},
		{
			name: 'get_user_profile',
			does: 'Returns your BoardBuddy profile.'
		}
	];

	const faqs = [
		{
			q: 'What is an MCP server for kanban?',
			a: "The Model Context Protocol (MCP) is an open standard that lets AI assistants call external tools. BoardBuddy's built-in MCP server exposes your board as tools, so an assistant like Claude Code or Cursor can read and change your tasks directly."
		},
		{
			q: 'Does BoardBuddy work with Claude Code and Cursor?',
			a: 'Yes. Claude Code reads the MCP config from .mcp.json and Cursor reads mcp.json. Both point at https://boardbuddy.cloud/mcp/sse with your API key as a Bearer token. Claude Desktop works through mcp-remote.'
		},
		{
			q: 'Do I need to install or host anything?',
			a: 'No. BoardBuddy runs in your browser and the MCP server is hosted at boardbuddy.cloud. You only add a few lines of JSON to your client.'
		},
		{
			q: 'How does authentication work?',
			a: 'You generate an API key in Settings and send it as Authorization: Bearer <key>. A missing or invalid key gets a 401. You can generate a separate key per client, revoke a key in Settings, and generate a new one if a key is lost.'
		},
		{
			q: 'What can the AI do on my board?',
			a: 'It can list columns and tasks, create, update, move and delete tasks, and read projects. Deleting a project that still has child tasks is blocked.'
		},
		{
			q: 'How much does BoardBuddy cost?',
			a: '$30 one-time for lifetime access. You can try it free for 3 days with no credit card.'
		},
		{
			q: 'What happens after the free trial?',
			a: "You'll be asked to pay the one-time $30 to keep using the app. There is no subscription and no recurring charge."
		},
		{
			q: 'Is the board shared with a team?',
			a: 'BoardBuddy is built for individual developers and small projects; your tasks belong to your account.'
		},
		{
			q: 'Can I use draw.io diagrams?',
			a: 'Yes. The draw.io editor is built in, so you can add architecture or flow diagrams to your tasks without leaving the board.'
		}
	];

	const softwareApplicationLd = {
		'@context': 'https://schema.org',
		'@type': 'SoftwareApplication',
		'@id': 'https://boardbuddy.cloud/#software',
		name: 'BoardBuddy',
		url: 'https://boardbuddy.cloud/',
		applicationCategory: 'BusinessApplication',
		operatingSystem: 'Web (any modern browser)',
		image: ogImage,
		screenshot: ogImage,
		featureList: [
			'Browser kanban board',
			'Unlimited tasks and nested projects',
			'Built-in draw.io diagram editor',
			'Built-in MCP server at /mcp/sse (Bearer API key) with 8 tools: list_columns, list_tasks, create_task, update_task, move_tasks, delete_task, get_project, get_user_profile',
			'3-day free trial, no credit card',
			'$30 one-time lifetime access'
		],
		offers: {
			'@type': 'Offer',
			name: 'BoardBuddy Lifetime Access',
			price: '30.00',
			priceCurrency: 'USD',
			availability: 'https://schema.org/InStock',
			url: 'https://boardbuddy.cloud/pricing'
		}
	};

	const faqPageLd = {
		'@context': 'https://schema.org',
		'@type': 'FAQPage',
		mainEntity: faqs.map((faq) => ({
			'@type': 'Question',
			name: faq.q,
			acceptedAnswer: { '@type': 'Answer', text: faq.a }
		}))
	};

	const breadcrumbLd = {
		'@context': 'https://schema.org',
		'@type': 'BreadcrumbList',
		itemListElement: [
			{
				'@type': 'ListItem',
				position: 1,
				name: 'BoardBuddy',
				item: 'https://boardbuddy.cloud/'
			},
			{
				'@type': 'ListItem',
				position: 2,
				name: 'Kanban MCP Server',
				item: canonical
			}
		]
	};

	function serializeJsonLd(value: unknown): string {
		return JSON.stringify(value).replace(/</g, '\\u003c');
	}

	const jsonLdHtml = [softwareApplicationLd, faqPageLd, breadcrumbLd]
		.map((entry) => `<script type="application/ld+json">${serializeJsonLd(entry)}</` + 'script>')
		.join('');

	const comparison = [
		{
			label: 'Setup',
			boardbuddy: 'Sign up, paste a key',
			local: 'Clone / npx / run a local server',
			saas: 'Workspace + API token + admin settings'
		},
		{
			label: 'Hosting',
			boardbuddy: 'Hosted for you',
			local: 'You run it',
			saas: 'Vendor SaaS'
		},
		{
			label: 'Pricing',
			boardbuddy: '$30 one-time',
			local: 'Typically free, you maintain it',
			saas: 'Per-seat subscription'
		},
		{
			label: 'Built-in diagrams',
			boardbuddy: 'draw.io',
			local: 'Varies',
			saas: 'Varies'
		},
		{
			label: 'Best for',
			boardbuddy: 'Solo developers and small projects',
			local: 'Developers who want everything local',
			saas: 'Teams already on those tools'
		}
	];
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={canonical} />
	<meta name="robots" content="index, follow" />
	<meta property="og:site_name" content="BoardBuddy" />
	<meta property="og:type" content="website" />
	<meta property="og:url" content={canonical} />
	<meta property="og:title" content={ogTitle} />
	<meta property="og:description" content={ogDescription} />
	<meta property="og:image" content={ogImage} />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta
		property="og:image:alt"
		content="BoardBuddy kanban board with draw.io diagrams and MCP server"
	/>
	<meta property="og:locale" content="en_US" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={ogTitle} />
	<meta name="twitter:description" content={ogDescription} />
	<meta name="twitter:image" content={ogImage} />
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- JSON-LD is serialized with `<` escaped -->
	{@html jsonLdHtml}
</svelte:head>

{#snippet codeBlock(id: string, label: string, code: string, open = false)}
	<details class="snippet" {open}>
		<summary>
			<span class="snippet-label">{label}</span>
			<button
				type="button"
				class={['copy-btn', { copied: copiedId === id }]}
				aria-label={copiedId === id ? `Copied ${label}` : `Copy ${label}`}
				onclick={(event) => {
					event.preventDefault();
					event.stopPropagation();
					copySnippet(id, code);
				}}
			>
				{copiedId === id ? 'Copied' : 'Copy'}
			</button>
		</summary>
		<pre><code>{code}</code></pre>
	</details>
{/snippet}

<div class="wrapper">
	<nav class="navbar">
		<div class="nav-content">
			<a href="/" class="nav-logo">BoardBuddy</a>
			<div class="nav-links">
				{#if user}
					<a href="/docs" class="nav-link">Docs</a>
					<a href="/app" class="nav-link">Go to Board</a>
					<form method="POST" action="/signout" class="nav-signout-form">
						<button type="submit" class="nav-link">Sign out</button>
					</form>
				{:else}
					<a href="/pricing" class="nav-link">Pricing</a>
					<a href="/docs" class="nav-link">Docs</a>
					<a href="/signin" class="nav-link">Login</a>
					<a href="/signup" class="nav-signup">Sign Up</a>
				{/if}
			</div>
		</div>
	</nav>

	<main class="page">
		<nav class="crumbs" aria-label="Breadcrumb">
			<ol>
				<li><a href="/">BoardBuddy</a></li>
				<li aria-current="page">Kanban MCP Server</li>
			</ol>
		</nav>

		<section class="hero">
			<div class="hero-grid">
				<div class="hero-copy">
					<h1>A kanban board your AI coding agent can actually use</h1>
					<p class="subhead">
						A simple browser kanban board with built-in draw.io diagrams. $30 once. MCP is built in.
					</p>
					<p class="support">
						BoardBuddy is a browser-based kanban board with a built-in MCP server. Connect Claude
						Code, Claude Desktop or Cursor with one API key, and your agent can list, create, update
						and move tasks while you watch the board change. No install, no self-hosting.
					</p>
					<div class="cta-row">
						<a href="/signup" class="cta-primary">Start your 3-day free trial</a>
						<a href="/pricing" class="cta-secondary">$30 one-time · yours for life</a>
					</div>
					<p class="microcopy">
						No credit card required to start. After the trial, a single $30 payment unlocks lifetime
						access (Stripe, with Link).
					</p>
				</div>
				<figure class="board-frame">
					<picture>
						<source srcset={screenshotDark} media="(prefers-color-scheme: dark)" />
						<img
							src={screenshot}
							alt="BoardBuddy kanban board with Backlog, To Do, In Progress, and Done"
						/>
					</picture>
				</figure>
			</div>
		</section>

		<section class="section" id="product">
			<div class="section-inner">
				<h2>More than a task list: boards, projects and diagrams</h2>
				<ul class="feature-list">
					<li>
						<strong>Kanban with drag-and-drop.</strong> Backlog, To Do, In Progress, Done.
					</li>
					<li>
						<strong>Nested projects.</strong> Group tasks under project cards and fetch them
						together with <code>get_project</code>.
					</li>
					<li>
						<strong>Built-in draw.io diagrams.</strong> Draw architecture or flow diagrams in the editor
						and keep them next to the task they explain.
					</li>
					<li>
						<strong>Runs in your browser.</strong> Nothing to install, nothing to host.
					</li>
				</ul>
			</div>
		</section>

		<section class="section" id="why">
			<h2>Why your agent needs a board outside the chat</h2>
			<p class="lede">
				Chat context disappears when a session ends. A task list pasted into a prompt goes stale the
				moment you edit it. BoardBuddy gives you and your agent one shared source of truth that
				outlives any session.
			</p>
			<div class="split">
				<article class="card">
					<h3>The problem with to-do lists in prompts</h3>
					<ul>
						<li>You re-explain the backlog at the start of every session.</li>
						<li>The agent has no way to record what it finished.</li>
						<li>You can't see progress without reading the transcript.</li>
					</ul>
				</article>
				<article class="card">
					<h3>What changes with a hosted MCP board</h3>
					<ul>
						<li>The agent calls <code>list_tasks</code> and starts from the real backlog.</li>
						<li>
							It moves cards to <strong>In Progress</strong> and <strong>Done</strong> as it works.
						</li>
						<li>You see the same board in your browser, with your own drag-and-drop on top.</li>
					</ul>
				</article>
			</div>
		</section>

		<section class="section" id="connect">
			<h2>Connect in under two minutes</h2>
			<h3>1. Generate an API key</h3>
			<p>
				Sign in, open Settings (gear icon, top right), scroll to <strong>MCP API Keys</strong>, name
				the key, click <strong>Generate</strong>, and copy it immediately. It is shown only once.
				You can name a separate key per client and revoke one in the same panel. The snippets below
				use
				<code>YOUR_API_KEY_HERE</code> as a placeholder.
			</p>
			<h3>2. Add BoardBuddy to your client</h3>
			<p>
				Point the client at <code>https://boardbuddy.cloud/mcp/sse</code>. The same steps are
				written up in the <a href="/docs">Docs</a>.
			</p>

			<div class="tablist" role="tablist" aria-label="MCP clients">
				<button
					type="button"
					class={['tab', { active: activeClient === 'claude' }]}
					role="tab"
					aria-selected={activeClient === 'claude'}
					onclick={() => (activeClient = 'claude')}
				>
					Claude Code
				</button>
				<button
					type="button"
					class={['tab', { active: activeClient === 'cursor' }]}
					role="tab"
					aria-selected={activeClient === 'cursor'}
					onclick={() => (activeClient = 'cursor')}
				>
					Cursor
				</button>
				<button
					type="button"
					class={['tab', { active: activeClient === 'desktop' }]}
					role="tab"
					aria-selected={activeClient === 'desktop'}
					onclick={() => (activeClient = 'desktop')}
				>
					Claude Desktop
				</button>
			</div>

			<div class="panel" role="tabpanel" hidden={activeClient !== 'claude'}>
				<h3>Claude Code</h3>
				<p>
					Project-level <code>.mcp.json</code> at your repo root. Include
					<code>"type": "sse"</code>. Claude Code skips a remote <code>url</code> that has no
					<code>type</code>.
				</p>
				{@render codeBlock('claude-code-json', '.mcp.json', claudeCodeJson, true)}
				<p>Or with the CLI (keeps the key out of version control if you use an env var):</p>
				{@render codeBlock('claude-code-cli', 'claude mcp add', claudeCodeCli)}
				<p class="note">
					Add <code>.mcp.json</code> to <code>.gitignore</code> if it contains a real key.
				</p>
			</div>

			<div class="panel" role="tabpanel" hidden={activeClient !== 'cursor'}>
				<h3>Cursor</h3>
				<p>
					<code>~/.cursor/mcp.json</code> (global) or <code>.cursor/mcp.json</code> (per project).
					This SSE config uses <code>url</code> and <code>headers</code>.
				</p>
				{@render codeBlock('cursor-json', 'mcp.json', cursorJson, true)}
				<p>
					Restart Cursor, then check Settings → MCP for a green <strong>boardbuddy</strong> entry.
				</p>
			</div>

			<div class="panel" role="tabpanel" hidden={activeClient !== 'desktop'}>
				<h3>Claude Desktop</h3>
				<p>
					Claude Desktop reaches remote servers through <code>mcp-remote</code>. Add this to
					<code>claude_desktop_config.json</code>, then restart:
				</p>
				{@render codeBlock(
					'claude-desktop-json',
					'claude_desktop_config.json',
					claudeDesktopJson,
					true
				)}
				<p class="note">
					Note: no space between <code>Authorization:</code> and <code>Bearer</code>.
				</p>
			</div>
		</section>

		<section class="section" id="tools">
			<h2>The 8 tools your agent gets</h2>
			<div class="table-scroll">
				<table>
					<caption class="sr-only">BoardBuddy MCP tools</caption>
					<thead>
						<tr>
							<th scope="col">Tool</th>
							<th scope="col">What it does</th>
						</tr>
					</thead>
					<tbody>
						{#each tools as tool (tool.name)}
							<tr>
								<th scope="row"><code>{tool.name}</code></th>
								<td data-label="What it does">{tool.does}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>

		<section class="section" id="workflow">
			<h2>A real workflow: plan, build, hand off</h2>

			<h3>1. Plan a feature into cards</h3>
			<p>Prompt:</p>
			{@render codeBlock('plan-prompt', 'Plan prompt', planPrompt)}
			<p>What the agent sends (abridged):</p>
			{@render codeBlock('plan-project', 'create_task project', planProjectCall)}
			{@render codeBlock('plan-task', 'create_task child', planTaskCall)}
			<p class="note">
				<code>create_task</code> returns the new card, including its <code>_id</code>. Use that id
				as
				<code>project_id</code> on the child tasks.
			</p>

			<h3>2. Work the top card</h3>
			{@render codeBlock('work-prompt', 'Work prompt', workPrompt)}
			{@render codeBlock('work-move', 'move_tasks', workMoveCall)}
			{@render codeBlock('work-update', 'update_task', workUpdateCall)}

			<h3>3. Resume tomorrow with zero re-explaining</h3>
			{@render codeBlock('resume-prompt', 'Resume prompt', resumePrompt)}
			{@render codeBlock('resume-call', 'list_tasks', resumeCall)}

			<h3>Make it automatic with CLAUDE.md or Cursor rules</h3>
			<p>
				Drop this in <code>CLAUDE.md</code> (Claude Code) or a <code>.cursor/rules/*.mdc</code> file
				(Cursor):
			</p>
			{@render codeBlock('rules', 'CLAUDE.md', rulesSnippet)}
		</section>

		<section class="section" id="compare">
			<h2>How BoardBuddy compares for agent task tracking</h2>
			<div class="table-scroll">
				<table>
					<caption class="sr-only">
						BoardBuddy compared with self-hosted MCP kanban repos and Jira or Linear MCP
					</caption>
					<thead>
						<tr>
							<th scope="col"> </th>
							<th scope="col">BoardBuddy</th>
							<th scope="col">Self-hosted / local MCP kanban repos</th>
							<th scope="col">Jira / Linear MCP</th>
						</tr>
					</thead>
					<tbody>
						{#each comparison as row (row.label)}
							<tr>
								<th scope="row">{row.label}</th>
								<td data-label="BoardBuddy">{row.boardbuddy}</td>
								<td data-label="Self-hosted / local MCP kanban repos">{row.local}</td>
								<td data-label="Jira / Linear MCP">{row.saas}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>

		<section class="section pricing" id="pricing">
			<h2>Pricing: pay once</h2>
			<p class="price-line">$30 one-time. Lifetime access.</p>
			<p>
				Includes the kanban board, unlimited tasks and projects, nested projects, draw.io diagrams
				and the MCP server. Start with a 3-day free trial, no credit card required.
			</p>
			<div class="cta-row">
				<a href="/signup" class="cta-primary">Start free trial</a>
				<a href="/pricing" class="cta-secondary">See what's included</a>
			</div>
		</section>

		<section class="section" id="faq">
			<h2>Frequently asked questions</h2>
			<div class="faq-list">
				{#each faqs as faq (faq.q)}
					<article>
						<h3>{faq.q}</h3>
						<p>{faq.a}</p>
					</article>
				{/each}
			</div>
		</section>

		<section class="section final-cta">
			<h2>Give your agent a board it can't lose</h2>
			<p>
				Connect Claude Code or Cursor in two minutes. $30 once, free for 3 days, no credit card.
			</p>
			<div class="cta-row">
				<a href="/signup" class="cta-primary">Start your free trial</a>
				<a href="/pricing" class="cta-secondary">View pricing</a>
			</div>
		</section>
	</main>

	<p class="sr-only" aria-live="polite">{copiedId ? 'Copied' : ''}</p>

	<footer class="landing-footer">
		<p class="public-footer">
			<span>&copy; {new Date().getFullYear()} BoardBuddy</span>
			<span aria-hidden="true">·</span>
			<span>Built by Benjamin Knox</span>
			<span aria-hidden="true">·</span>
			<a href="/pricing">Pricing</a>
			<span aria-hidden="true">·</span>
			<a href="/docs">Docs</a>
			<span aria-hidden="true">·</span>
			<a href="/privacy">Privacy</a>
			<span aria-hidden="true">·</span>
			<a href="/terms">Terms</a>
			<span aria-hidden="true">·</span>
			<a href="mailto:ben@knoxes.email">ben@knoxes.email</a>
			<span aria-hidden="true">·</span>
			<a href="https://knox.pro" target="_blank" rel="noopener noreferrer">knox.pro</a>
			<span aria-hidden="true">·</span>
			<a href="https://github.com/awenovations/boardbuddy" target="_blank" rel="noopener noreferrer"
				>GitHub</a
			>
		</p>
	</footer>
</div>

<style lang="scss">
	.wrapper {
		min-height: 100vh;
		display: flex;
		flex-direction: column;
		background: var(--aura-background);
		width: 100%;
		max-width: 100%;
		overflow-x: clip;
		color: var(--aura-font-color);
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
		color: var(--aura-secondary-60);
		text-decoration: none;
		letter-spacing: -0.02em;
	}

	.nav-links {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		flex-wrap: wrap;
	}

	.nav-signout-form {
		display: inline;
		margin: 0;
	}

	.nav-link,
	.nav-signup,
	.tab,
	.copy-btn,
	.cta-primary,
	.cta-secondary,
	summary {
		min-height: 44px;
		box-sizing: border-box;
	}

	.nav-link {
		display: inline-flex;
		align-items: center;
		color: var(--aura-tertiary-60);
		padding: 0.5rem 1rem;
		border-radius: 0.5rem;
		font: var(--aura-default-regular);
		text-decoration: none;
		background: none;
		border: none;
		cursor: pointer;

		&:hover {
			color: var(--aura-secondary-60);
		}
	}

	.nav-signup,
	.cta-primary,
	.copy-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: var(--aura-light-secondary-60);
		color: var(--aura-white-smoke);
		border: none;
		border-radius: 0.5rem;
		font: var(--aura-default-semibold);
		text-decoration: none;
		cursor: pointer;
	}

	.nav-signup {
		padding: 0.5rem 1.25rem;
	}

	.cta-primary:hover,
	.nav-signup:hover,
	.copy-btn:hover,
	.copy-btn.copied {
		filter: brightness(1.08);
		color: var(--aura-white-smoke);
	}

	.page {
		flex: 1;
		width: 100%;
		min-width: 0;
		padding: 6.5rem 0 2.5rem;
		box-sizing: border-box;
	}

	.crumbs {
		max-width: 76rem;
		margin: 0 auto 1rem;
		padding: 0 1.5rem;
		box-sizing: border-box;
	}

	.crumbs ol {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		list-style: none;
		padding: 0;
		margin: 0;
		font: var(--aura-default-regular);
		font-size: 0.875rem;
		color: var(--aura-tertiary-60);
	}

	.crumbs li:not(:last-child)::after {
		content: '/';
		margin-left: 0.35rem;
	}

	.hero {
		padding: 0 1.5rem 2.5rem;
		background: var(--aura-background);
	}

	.hero-grid {
		max-width: 76rem;
		margin: 0 auto;
		display: grid;
		grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr);
		gap: 2rem;
		align-items: center;
	}

	.hero-copy {
		min-width: 0;
	}

	h1 {
		font: var(--aura-display2);
		color: var(--aura-secondary-60);
		line-height: 1.12;
		margin: 0 0 0.85rem;
		text-wrap: balance;
	}

	h2 {
		font: var(--aura-h3);
		color: var(--aura-secondary-60);
		margin: 0;
		text-wrap: balance;
		line-height: 1.25;
	}

	h3 {
		font: var(--aura-default-semibold);
		color: var(--aura-font-color);
		font-size: 1.05rem;
		margin: 0;
		line-height: 1.35;
	}

	.subhead {
		margin: 0 0 0.85rem;
		font: var(--aura-default-semibold);
		color: var(--aura-font-color);
		font-size: 1.15rem;
		line-height: 1.45;
	}

	.support,
	.lede,
	.section p,
	.note,
	.microcopy {
		font: var(--aura-default-regular);
		color: var(--aura-tertiary-60);
		line-height: 1.65;
		margin: 0;
	}

	.microcopy {
		margin-top: 0.9rem;
		font-size: 0.9rem;
	}

	.cta-row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin-top: 1.25rem;
		align-items: center;
	}

	.cta-primary,
	.cta-secondary {
		padding: 0.75rem 1.2rem;
		max-width: 100%;
		line-height: 1.3;
		text-align: center;
	}

	.cta-secondary {
		background: var(--aura-container-background);
		color: var(--aura-informational-50);
		border: 2px solid var(--aura-informational-50);
		border-radius: 0.5rem;
		font: var(--aura-default-semibold);
		text-decoration: none;

		&:hover {
			background: color-mix(
				in srgb,
				var(--aura-informational-50) 12%,
				var(--aura-container-background)
			);
		}
	}

	.board-frame {
		margin: 0;
		min-width: 0;
		background: var(--aura-container-background);
		border: 1px solid var(--aura-container-border-color);
		border-radius: 0.85rem;
		overflow: hidden;
		box-shadow: var(--aura-container-drop-shadow);
	}

	.board-frame img {
		display: block;
		width: 100%;
		height: auto;
	}

	.section {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		width: min(52rem, calc(100% - 3rem));
		margin: 0 auto 2.75rem;
		min-width: 0;
		background: var(--aura-background);
	}

	.section-inner {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		min-width: 0;
	}

	.split {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
	}

	.card,
	.faq-list article,
	.feature-list,
	.final-cta,
	.table-scroll,
	.panel {
		background: var(--aura-container-background);
		border: 1px solid var(--aura-container-border-color);
		border-radius: 0.75rem;
	}

	.card,
	.faq-list article,
	.feature-list,
	.final-cta,
	.panel {
		padding: 1.15rem 1.25rem;
		min-width: 0;
	}

	.feature-list,
	.card ul {
		margin: 0.35rem 0 0;
		padding-left: 1.25rem;
		list-style: disc;
		display: flex;
		flex-direction: column;
		gap: 0.65rem;
	}

	.feature-list {
		margin-top: 0;
	}

	.card ul {
		color: var(--aura-tertiary-60);
		font: var(--aura-default-regular);
		line-height: 1.55;
	}

	.feature-list li,
	.card li {
		padding-left: 0.15rem;
	}

	.feature-list strong,
	p strong,
	li strong {
		color: var(--aura-font-color);
	}

	a {
		color: var(--aura-informational-50);
	}

	.nav-link,
	.nav-signup,
	.cta-primary,
	.copy-btn {
		color: var(--aura-white-smoke);
	}

	.nav-link {
		color: var(--aura-tertiary-60);
	}

	code {
		font-family: ui-monospace, monospace;
		font-size: 0.875em;
		background: color-mix(in srgb, var(--aura-secondary-60) 14%, transparent);
		padding: 0.1em 0.35em;
		border-radius: 0.25rem;
		overflow-wrap: anywhere;
	}

	.note {
		font-size: 0.9rem;
	}

	.tablist {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.tab {
		flex: 1 1 8rem;
		padding: 0.55rem 0.9rem;
		border-radius: 0.5rem;
		border: 1px solid var(--aura-container-border-color);
		background: var(--aura-container-background);
		color: var(--aura-font-color);
		font: var(--aura-default-semibold);
		cursor: pointer;

		&.active {
			background: var(--aura-light-secondary-60);
			color: var(--aura-white-smoke);
			border-color: var(--aura-light-secondary-60);
		}
	}

	.panel {
		display: flex;
		flex-direction: column;
		gap: 0.85rem;
	}

	.panel[hidden] {
		display: none;
	}

	.snippet {
		min-width: 0;
		max-width: 100%;
		border: 1px solid var(--aura-container-border-color);
		border-radius: 0.5rem;
		background: var(--aura-background);
	}

	summary {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 0.35rem 0.55rem 0.35rem 0.9rem;
		cursor: pointer;
		list-style: none;

		&::-webkit-details-marker {
			display: none;
		}
	}

	.snippet-label {
		font-family: ui-monospace, monospace;
		font-size: 0.85rem;
		color: var(--aura-font-color);
		overflow-wrap: anywhere;
	}

	.copy-btn {
		padding: 0.4rem 0.85rem;
		flex-shrink: 0;
		font-size: 0.85rem;
	}

	pre {
		margin: 0;
		max-width: 100%;
		max-height: 14rem;
		box-sizing: border-box;
		padding: 0.85rem 1rem 1rem;
		overflow: auto;
		font-family: ui-monospace, monospace;
		font-size: 0.8125rem;
		line-height: 1.55;
		color: var(--aura-font-color);
		white-space: pre;
	}

	pre code {
		background: none;
		padding: 0;
		font-size: inherit;
		color: inherit;
	}

	.table-scroll {
		max-width: 100%;
		overflow-x: auto;
	}

	table {
		width: 100%;
		border-collapse: collapse;
	}

	th,
	td {
		text-align: left;
		vertical-align: top;
		padding: 0.75rem 1rem;
		border-bottom: 1px solid var(--aura-container-border-color);
		font: var(--aura-default-regular);
		color: var(--aura-tertiary-60);
		line-height: 1.5;
	}

	thead th {
		font: var(--aura-default-semibold);
		color: var(--aura-font-color);
		background: color-mix(in srgb, var(--aura-secondary-60) 12%, var(--aura-container-background));
	}

	tbody tr:last-child th,
	tbody tr:last-child td {
		border-bottom: none;
	}

	th[scope='row'] {
		color: var(--aura-font-color);
		font: var(--aura-default-semibold);
	}

	th[scope='row'] code {
		color: var(--aura-secondary-60);
		background: none;
		padding: 0;
	}

	.price-line {
		font: var(--aura-h3);
		color: var(--aura-font-color);
		margin: 0;
	}

	.faq-list {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.final-cta {
		gap: 0.75rem;
	}

	.landing-footer {
		padding: 1.5rem;
		border-top: 1px solid var(--aura-container-border-color);
		background: var(--aura-background);
	}

	.public-footer {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		align-items: center;
		gap: 0.35rem 0.45rem;
		max-width: 80rem;
		margin: 0 auto;
		text-align: center;
		line-height: 1.5;
		color: var(--aura-tertiary-60);
		font-size: 0.85rem;
	}

	.public-footer a {
		color: var(--aura-informational-50);
		text-decoration: underline;
		text-underline-offset: 0.15em;
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}

	a:focus-visible,
	button:focus-visible,
	summary:focus-visible {
		outline: 2px solid var(--aura-informational-50);
		outline-offset: 2px;
	}

	@media (max-width: 860px) {
		.hero-grid,
		.split {
			grid-template-columns: 1fr;
		}

		.cta-primary,
		.cta-secondary {
			width: 100%;
		}

		.tab {
			flex: 1 1 100%;
		}
	}

	@media (max-width: 720px) {
		.nav-content {
			padding: 0.65rem 0.85rem;
		}

		.nav-links {
			gap: 0.35rem;
		}

		.nav-link,
		.nav-signup {
			padding: 0.45rem 0.7rem;
		}

		.page {
			padding-top: 7.25rem;
		}

		.hero,
		.crumbs {
			padding-left: 1rem;
			padding-right: 1rem;
		}

		.section {
			width: min(52rem, calc(100% - 2rem));
		}

		h1 {
			font-size: 1.7rem;
		}

		table thead {
			position: absolute;
			width: 1px;
			height: 1px;
			padding: 0;
			margin: -1px;
			overflow: hidden;
			clip: rect(0, 0, 0, 0);
			white-space: nowrap;
			border: 0;
		}

		table,
		tbody,
		tr,
		th,
		td {
			display: block;
			width: auto;
		}

		tbody tr {
			padding: 0.85rem 1rem;
			border-bottom: 1px solid var(--aura-container-border-color);
		}

		tbody tr:last-child {
			border-bottom: none;
		}

		th,
		td {
			border-bottom: none;
			padding: 0.15rem 0;
		}

		td[data-label]::before {
			content: attr(data-label);
			display: block;
			margin-top: 0.45rem;
			font: var(--aura-default-semibold);
			font-size: 0.7rem;
			letter-spacing: 0.04em;
			text-transform: uppercase;
			color: var(--aura-tertiary-60);
		}
	}
</style>
