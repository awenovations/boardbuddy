<script lang="ts">
	import { page } from '$app/state';
	import Container from '@awenovations/aura/container.svelte';
	import PublicFooter from '$lib/components/marketing/public-footer.svelte';

	const user = $derived(page.data.user);

	let copiedId = $state<string | null>(null);
	let copyTimer: ReturnType<typeof setTimeout> | undefined;

	type Inline =
		| { t: 'text'; v: string }
		| { t: 'code'; v: string }
		| { t: 'strong'; v: string }
		| { t: 'link'; v: string; href: string; external?: boolean };

	type ToolRow = { name: string; does: Inline[]; args: Inline[] };
	type TroubleRow = { id: string; symptom: Inline[]; fix: Inline[] };

	function codes(text: string): Inline[] {
		return text
			.split(/(`[^`]+`)/g)
			.filter((part) => part !== '')
			.map((part) =>
				part.startsWith('`') && part.endsWith('`') && part.length >= 2
					? { t: 'code', v: part.slice(1, -1) }
					: { t: 'text', v: part }
			);
	}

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

	const claudeCodeCommand = [
		'claude mcp add --transport sse boardbuddy https://boardbuddy.cloud/mcp/sse \\',
		'  --header "Authorization: Bearer YOUR_API_KEY"'
	].join('\n');

	const claudeCodeJson = JSON.stringify(
		{
			mcpServers: {
				boardbuddy: {
					type: 'sse',
					url: 'https://boardbuddy.cloud/mcp/sse',
					headers: {
						Authorization: 'Bearer ${BOARDBUDDY_API_KEY}'
					}
				}
			}
		},
		null,
		2
	);

	const claudeDesktopJson = JSON.stringify(
		{
			mcpServers: {
				boardbuddy: {
					command: 'npx',
					args: [
						'mcp-remote',
						'https://boardbuddy.cloud/mcp/sse',
						'--header',
						'Authorization:Bearer YOUR_API_KEY'
					]
				}
			}
		},
		null,
		2
	);

	const cursorJson = JSON.stringify(
		{
			mcpServers: {
				boardbuddy: {
					url: 'https://boardbuddy.cloud/mcp/sse',
					headers: {
						Authorization: 'Bearer ${env:BOARDBUDDY_API_KEY}'
					}
				}
			}
		},
		null,
		2
	);

	const windsurfJson = JSON.stringify(
		{
			mcpServers: {
				boardbuddy: {
					serverUrl: 'https://boardbuddy.cloud/mcp/sse',
					headers: {
						Authorization: 'Bearer ${env:BOARDBUDDY_API_KEY}'
					}
				}
			}
		},
		null,
		2
	);

	const vscodeJson = JSON.stringify(
		{
			mcpServers: {
				boardbuddy: {
					type: 'sse',
					url: 'https://boardbuddy.cloud/mcp/sse',
					headers: {
						Authorization: 'Bearer ${BOARDBUDDY_API_KEY}'
					}
				}
			}
		},
		null,
		2
	);

	const cursorEnvToken = '${env:NAME}';
	const vscodeEnvToken = '${BOARDBUDDY_API_KEY}';

	const curlCommand =
		'curl -N -H "Authorization: Bearer YOUR_API_KEY" https://boardbuddy.cloud/mcp/sse';

	const mcpRemoteCommand =
		'npx mcp-remote https://boardbuddy.cloud/mcp/sse --header "Authorization:Bearer YOUR_API_KEY"';

	const testPrompt =
		'Use BoardBuddy: list the columns, then show me every card in "In Progress". If it\'s empty, create a task titled "MCP is connected" in "To Do".';

	const pageLinks = [
		{ href: '#getting-started', label: 'Getting started' },
		{ href: '#boards', label: 'Boards, columns & projects' },
		{ href: '#diagrams', label: 'Diagrams' },
		{ href: '#mcp', label: 'AI assistants & MCP' }
	];

	const jumpLinks = [
		{ href: '#claude-code', label: 'Claude Code' },
		{ href: '#claude-desktop', label: 'Claude Desktop' },
		{ href: '#cursor', label: 'Cursor' },
		{ href: '#windsurf', label: 'Windsurf' },
		{ href: '#vscode', label: 'VS Code' },
		{ href: '#generic', label: 'Other clients' },
		{ href: '#tools', label: 'Tools' },
		{ href: '#troubleshooting', label: 'Troubleshooting' }
	];

	const platforms = [
		{
			name: 'macOS',
			path: '~/Library/Application Support/Claude/claude_desktop_config.json'
		},
		{ name: 'Linux', path: '~/.config/Claude/claude_desktop_config.json' },
		{ name: 'Windows', path: '%APPDATA%\\Claude\\claude_desktop_config.json' }
	];

	const genericSettings: { setting: string; value: Inline[] }[] = [
		{
			setting: 'Transport',
			value: [
				{ t: 'text', v: 'SSE (legacy HTTP+SSE). Streamable HTTP is ' },
				{ t: 'strong', v: 'not' },
				{ t: 'text', v: ' offered' }
			]
		},
		{
			setting: 'SSE URL',
			value: codes(
				'`https://boardbuddy.cloud/mcp/sse` (GET; the server then sends `event: endpoint` with `/mcp/message?sessionId=…`, and the client POSTs JSON-RPC there)'
			)
		},
		{
			setting: 'Auth header',
			value: codes('`Authorization: Bearer YOUR_API_KEY` (static key; OAuth is not supported)')
		},
		{ setting: 'Server name', value: codes('`boardbuddy`') }
	];

	const tools: ToolRow[] = [
		{
			name: 'list_columns',
			does: codes('Exact column names: Backlog, To Do, In Progress, Done'),
			args: codes('none')
		},
		{
			name: 'list_tasks',
			does: codes(
				'List your cards; filter by project, column, or root-level only. Diagrams are omitted unless `include_diagrams` is true. Defaults to 50 cards.'
			),
			args: codes(
				'`project_id`, `column`, `root_only`, `limit`, `summary`, `include_description`, `include_diagrams`'
			)
		},
		{
			name: 'create_task',
			does: codes('Create a task or project card in a column'),
			args: codes(
				'`title`*, `column`*, `description`, `assignee`, `type`, `card_type` (`task`/`project`), `project_id`'
			)
		},
		{
			name: 'update_task',
			does: codes('Change any field on a card'),
			args: codes(
				'`id`*, `title`, `description`, `assignee`, `type`, `column`, `order` (`-1` = append to column and renumber), `card_type`, `project_id`'
			)
		},
		{
			name: 'delete_task',
			does: codes("Delete a card. Blocked if it's a project that still has children"),
			args: codes('`id`*')
		},
		{
			name: 'move_tasks',
			does: codes('Move/reorder one or more cards'),
			args: codes('`tasks`*: `[{_id, column, order}]`')
		},
		{
			name: 'get_project',
			does: codes(
				'A project card plus its child tasks. Diagrams are omitted unless `include_diagrams` is true.'
			),
			args: codes('`project_id`*, `limit`, `summary`, `include_description`, `include_diagrams`')
		},
		{
			name: 'get_user_profile',
			does: codes('Your BoardBuddy profile'),
			args: codes('none')
		}
	];

	const troubleshooting: TroubleRow[] = [
		{
			id: 'missing-key',
			symptom: [{ t: 'code', v: '401 Missing API key' }],
			fix: [
				{ t: 'text', v: "Your client isn't sending the header. Check spelling: " },
				{ t: 'code', v: 'Authorization' },
				{ t: 'text', v: ', value ' },
				{ t: 'code', v: 'Bearer <key>' }
			]
		},
		{
			id: 'invalid-key',
			symptom: [{ t: 'code', v: '401 Invalid API key' }],
			fix: codes('Key is wrong or revoked. Generate a new one in Settings → MCP API Keys')
		},
		{
			id: 'session',
			symptom: [{ t: 'code', v: '404 Session not found' }],
			fix: codes('The SSE connection dropped. Restart your MCP client')
		},
		{
			id: 'claude-code-skip',
			symptom: codes('Claude Code ignores the server'),
			fix: codes('Add `"type": "sse"` to the `.mcp.json` entry; run `/mcp`')
		},
		{
			id: 'claude-desktop',
			symptom: codes('Claude Desktop shows nothing'),
			fix: codes(
				'Check JSON syntax, no space after `Authorization:`, Node.js installed, restart fully'
			)
		},
		{
			id: 'empty-header',
			symptom: codes('Cursor/Windsurf header is empty'),
			fix: codes("The env var wasn't set before the app started; set it and restart the app")
		},
		{
			id: 'paywall',
			symptom: [{ t: 'code', v: '402 Trial ended' }],
			fix: [
				{
					t: 'text',
					v: 'The account is past the 72-hour trial and does not have lifetime access. Unlock it at '
				},
				{
					t: 'link',
					v: 'https://boardbuddy.cloud/paywall',
					href: 'https://boardbuddy.cloud/paywall'
				},
				{ t: 'text', v: '.' }
			]
		},
		{
			id: 'project-children',
			symptom: [{ t: 'code', v: 'Cannot delete project that contains N item(s)' }],
			fix: codes('Use `list_tasks` with the project id; move or delete children first')
		}
	];
</script>

{#snippet inlines(parts: Inline[])}
	{#each parts as part, i (`${i}:${part.t}:${part.v}`)}
		{#if part.t === 'code'}
			<code>{part.v}</code>
		{:else if part.t === 'strong'}
			<strong>{part.v}</strong>
		{:else if part.t === 'link'}
			<a
				href={part.href}
				class="inline-link"
				target={part.external ? '_blank' : undefined}
				rel={part.external ? 'noopener noreferrer' : undefined}
			>
				{part.v}
			</a>
		{:else}
			{part.v}
		{/if}
	{/each}
{/snippet}

{#snippet snippetBlock(id: string, label: string, code: string)}
	<div class="snippet">
		<div class="snippet-bar">
			<span class="snippet-label">{label}</span>
			<button
				type="button"
				class={['copy-btn', { copied: copiedId === id }]}
				aria-label={copiedId === id ? `Copied ${label}` : `Copy ${label}`}
				onclick={() => copySnippet(id, code)}
			>
				{copiedId === id ? 'Copied' : 'Copy'}
			</button>
		</div>
		<Container variant="filled" class="code-block" clearPadding>
			<pre><code>{code}</code></pre>
		</Container>
	</div>
{/snippet}

<svelte:head>
	<title>BoardBuddy Docs</title>
	<meta
		name="description"
		content="BoardBuddy docs: a 3-day free trial, four-column boards, projects, draw.io diagrams on a card, and optional MCP setup for Claude, Cursor, and other agents."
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
					<a href="/pricing" class="nav-link">Pricing</a>
					<a href="/docs" class="nav-link nav-link-current" aria-current="page">Docs</a>
					<a href="/signin" class="nav-link">Login</a>
					<a href="/signup" class="nav-signup">Sign Up</a>
				{/if}
			</div>
		</div>
	</nav>

	<main class="docs-main">
		<div class="docs-hero">
			<h1 class="hero-title">BoardBuddy Docs</h1>
			<p class="hero-lede">
				A simple board for daily work: four columns, projects, and a draw.io diagram on any card.
				Connecting an AI assistant is optional.
			</p>
		</div>

		<nav class="jump-nav" aria-label="On this page">
			<ul class="jump-list">
				{#each pageLinks as link (link.href)}
					<li><a href={link.href}>{link.label}</a></li>
				{/each}
			</ul>
		</nav>

		<div class="docs-content">
			<section class="doc-section doc-card" id="getting-started">
				<h2 class="section-title">Getting started</h2>
				<p class="section-body">
					Create an account and open your board. The trial lasts 3 days from sign-up, and no card is
					required.
				</p>
				<p class="section-body">
					When the trial ends, lifetime access is <strong>$30 once</strong>. There is no
					subscription. Checkout is on the paywall and runs through Stripe.
				</p>
				<p class="section-actions">
					<a class="cta" href="/signup">Start 3-day free trial</a>
					<a class="text-link" href="/pricing">Pricing</a>
				</p>
			</section>

			<section class="doc-section doc-card" id="boards">
				<h2 class="section-title">Boards, columns &amp; projects</h2>
				<p class="section-body">
					The board has four columns: <strong>Backlog</strong>, <strong>To Do</strong>,
					<strong>In Progress</strong>, and <strong>Done</strong>. Drag a card into another column,
					or reorder it inside the column it is already in.
				</p>
				<p class="section-body">
					A project is a card that groups other cards. Create a card, set its type to
					<strong>Project</strong>, then open that project and add tasks inside it.
				</p>
			</section>

			<section class="doc-section doc-card" id="diagrams">
				<h2 class="section-title">Built-in draw.io diagrams</h2>
				<p class="section-body">
					Open any card and edit its description. In the description toolbar, click the diagram
					button (the flowchart icon). draw.io opens on that card.
				</p>
				<p class="section-body">
					Draw, then save with <strong>Ctrl+S</strong> (⌘S on Mac). The diagram is stored on the card,
					next to the text. Double-click a diagram in the description to edit it again.
				</p>
				<p class="section-body">
					There is no separate diagram file, and there is no MCP tool that draws diagrams.
				</p>
			</section>

			<section class="doc-section" id="mcp">
				<h2 class="section-title">AI assistants &amp; MCP (optional)</h2>
				<p class="section-body">
					An agent can list, create, and move your cards over MCP. This is optional. The board works
					without it.
				</p>
				<p class="facts">
					<strong>Endpoint:</strong>
					<code>https://boardbuddy.cloud/mcp/sse</code> (SSE transport)
				</p>
				<p class="facts">
					<strong>Auth:</strong> header <code>Authorization: Bearer YOUR_API_KEY</code>
				</p>
			</section>

			<section class="doc-section">
				<h2 class="section-title">1. Generate an API key</h2>
				<p class="section-body">
					Open BoardBuddy → settings icon (top right) → scroll to <strong>MCP API Keys</strong> →
					name the key (e.g. "Claude Code") → <strong>Generate</strong>. Copy it immediately. It's
					shown once. You can revoke it any time in the same place.
				</p>
			</section>

			<section class="doc-section">
				<h2 class="section-title">2. Pick your client</h2>
				<p class="section-body">
					Replace <code>YOUR_API_KEY</code> in every snippet. For files you commit, use an environment
					variable instead of pasting the key.
				</p>
				<nav class="jump-nav" aria-label="MCP clients">
					<ul class="jump-list">
						{#each jumpLinks as link (link.href)}
							<li><a href={link.href}>{link.label}</a></li>
						{/each}
					</ul>
				</nav>
			</section>

			<section class="doc-section" id="claude-code">
				<h2 class="section-title">Claude Code</h2>
				<p class="section-body">One command:</p>
				{@render snippetBlock('claude-code-cmd', 'claude mcp add', claudeCodeCommand)}
				<p class="section-body">
					Or a commit-safe project file <code>.mcp.json</code>.
					<strong>Note <code>"type": "sse"</code></strong>. Claude Code skips entries that have a
					<code>url</code> but no <code>type</code>.
				</p>
				{@render snippetBlock('claude-code-json', '.mcp.json', claudeCodeJson)}
				<p class="section-body">
					Then <code>export BOARDBUDDY_API_KEY=YOUR_API_KEY</code> in your shell profile, restart
					Claude Code, run <code>/mcp</code> and confirm <code>boardbuddy</code> is connected. Add
					<code>.mcp.json</code> to <code>.gitignore</code> if you paste the literal key. The repo
					file <code>.mcp.json.example</code> is this same shape, including
					<code>"type": "sse"</code>, with a <code>YOUR_API_KEY_HERE</code> placeholder and a
					<code>_dev_url</code> hint for local development.
				</p>
			</section>

			<section class="doc-section" id="claude-desktop">
				<h2 class="section-title">Claude Desktop</h2>
				<p class="section-body">
					Edit the config file, then <strong>fully restart</strong> Claude Desktop. Requires Node.js
					(for <code>npx</code>).
				</p>
				<div class="platform-paths">
					{#each platforms as platform (platform.name)}
						<div class="platform-row">
							<span class="platform-name">{platform.name}</span>
							<code class="platform-path">{platform.path}</code>
						</div>
					{/each}
				</div>
				{@render snippetBlock(
					'claude-desktop-json',
					'claude_desktop_config.json',
					claudeDesktopJson
				)}
				<p class="section-note">
					<strong>No space after <code>Authorization:</code>.</strong> The header value in
					<code>args</code> is <code>Authorization:Bearer YOUR_API_KEY</code>.
				</p>
			</section>

			<section class="doc-section" id="cursor">
				<h2 class="section-title">Cursor</h2>
				<p class="section-body">
					Create <code>.cursor/mcp.json</code> in your project, or
					<code>~/.cursor/mcp.json</code> for every project. This matches Cursor's remote server
					shape: <code>url</code> and <code>headers</code>, with no <code>type</code> field. Do not
					copy it into Claude Code. Claude Code requires <code>"type": "sse"</code>.
				</p>
				{@render snippetBlock('cursor-json', '.cursor/mcp.json', cursorJson)}
				<p class="section-body">
					Set <code>BOARDBUDDY_API_KEY</code> in your shell profile or system environment, then
					fully restart Cursor. Cursor interpolates <code>{cursorEnvToken}</code> in
					<code>url</code>
					and
					<code>headers</code>. Remote servers don't support <code>envFile</code>. To skip env vars,
					put the literal <code>Bearer YOUR_API_KEY</code> in <code>headers</code>, and don't commit
					the file. Source:
					<a
						class="inline-link"
						href="https://cursor.com/docs/mcp"
						target="_blank"
						rel="noopener noreferrer">https://cursor.com/docs/mcp</a
					>
				</p>
			</section>

			<section class="doc-section" id="windsurf">
				<h2 class="section-title">
					Windsurf <span class="beta-label">(community / beta config)</span>
				</h2>
				<p class="community-note">
					<span class="note-kicker">Community / beta config</span>
					The JSON uses <code>serverUrl</code> and <code>headers</code>, which is the remote shape
					in Windsurf's published docs. The config file path depends on the build, so open it from
					the app instead of guessing the folder.
				</p>
				<p class="section-body">
					In Cascade, open the MCP menu → <strong>Open MCP config file</strong>, then add the
					server. Windsurf's remote field is <code>serverUrl</code>. SSE is supported.
				</p>
				{@render snippetBlock('windsurf-json', 'Windsurf MCP config', windsurfJson)}
				<p class="section-body">
					Set <code>BOARDBUDDY_API_KEY</code> in the environment Windsurf runs in, restart, then
					press
					<strong>Refresh</strong> in the MCP panel. File location varies by build (documented as
					<code>~/.codeium/windsurf/mcp_config.json</code> for the editor and
					<code>~/.config/devin/mcp_config.json</code> for the newer Cortex-managed config), so use
					the
					<strong>Open MCP config file</strong> button. Source:
					<a
						class="inline-link"
						href="https://docs.devin.ai/windsurf/plugins/cascade/mcp"
						target="_blank"
						rel="noopener noreferrer">https://docs.devin.ai/windsurf/plugins/cascade/mcp</a
					>
				</p>
			</section>

			<section class="doc-section" id="vscode">
				<h2 class="section-title">VS Code (Copilot)</h2>
				<p class="section-body">
					For the current Copilot harness, save this as
					<code>~/.copilot/mcp-config.json</code> (or <code>$COPILOT_HOME/mcp-config.json</code>).
					The top-level key is <code>mcpServers</code>, the transport is <code>sse</code>, and the
					key is read from <code>{vscodeEnvToken}</code> in the environment. Do not put the literal key
					in a file you commit.
				</p>
				{@render snippetBlock('vscode-json', 'mcp-config.json', vscodeJson)}
				<p class="section-body">
					<code>.vscode/mcp.json</code> with a top-level <code>servers</code> object is the older
					editor-managed format. VS Code's docs now point new setups at the portable file above.
					Source:
					<a
						class="inline-link"
						href="https://code.visualstudio.com/docs/copilot/reference/mcp-configuration"
						target="_blank"
						rel="noopener noreferrer"
						>https://code.visualstudio.com/docs/copilot/reference/mcp-configuration</a
					>
				</p>
			</section>

			<section class="doc-section" id="generic">
				<h2 class="section-title">Any other MCP client (generic SSE)</h2>
				<div class="table-scroll">
					<table class="data-table">
						<caption class="sr-only">Generic SSE connection settings</caption>
						<thead>
							<tr>
								<th scope="col">Setting</th>
								<th scope="col">Value</th>
							</tr>
						</thead>
						<tbody>
							{#each genericSettings as row (row.setting)}
								<tr>
									<th scope="row">{row.setting}</th>
									<td data-label="Value">{@render inlines(row.value)}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				<p class="section-body">
					If your client has a <code>command</code>-only config, use the same bridge as Claude
					Desktop (no space after <code>Authorization:</code>):
				</p>
				{@render snippetBlock('mcp-remote', 'npx mcp-remote', mcpRemoteCommand)}
				<p class="section-body">
					Quick connectivity check from a terminal. An invalid key returns 401. A valid key keeps
					the connection open and streams <code>event: endpoint</code>.
				</p>
				{@render snippetBlock('curl', 'curl', curlCommand)}
				<p class="section-body">
					Interactive debugging: <code>npx @modelcontextprotocol/inspector</code> → choose
					<strong>SSE</strong>, paste the URL, add the Authorization header.
				</p>
			</section>

			<section class="doc-section">
				<h2 class="section-title">First prompt to test it</h2>
				<blockquote class="test-prompt">
					<p>{testPrompt}</p>
				</blockquote>
				<div class="prompt-actions">
					<button
						type="button"
						class={['copy-btn', { copied: copiedId === 'test-prompt' }]}
						aria-label={copiedId === 'test-prompt' ? 'Copied test prompt' : 'Copy test prompt'}
						onclick={() => copySnippet('test-prompt', testPrompt)}
					>
						{copiedId === 'test-prompt' ? 'Copied' : 'Copy prompt'}
					</button>
				</div>
				<p class="section-body">
					Expected: the agent calls <code>list_columns</code> (<code>Backlog</code>,
					<code>To Do</code>, <code>In Progress</code>, <code>Done</code>), then
					<code>list_tasks</code> (<code>column: "In Progress"</code>), then possibly
					<code>create_task</code>. Refresh your board in the browser; the new card should be there.
				</p>
				<p class="tip">
					<span class="note-kicker">Tip</span>
					Ask your agent for column names first (<code>list_columns</code>) and filter with
					<code>list_tasks</code> <code>column</code> or <code>project_id</code> before raising
					<code>limit</code>. Diagrams stay out of the response unless you pass
					<code>include_diagrams</code>.
				</p>
			</section>

			<section class="doc-section" id="tools">
				<h2 class="section-title">Tools your agent gets</h2>
				<div class="table-scroll">
					<table class="data-table">
						<caption class="sr-only">BoardBuddy MCP tools</caption>
						<thead>
							<tr>
								<th scope="col">Tool</th>
								<th scope="col">What it does</th>
								<th scope="col">Key arguments</th>
							</tr>
						</thead>
						<tbody>
							{#each tools as tool (tool.name)}
								<tr>
									<th scope="row"><code>{tool.name}</code></th>
									<td data-label="What it does">{@render inlines(tool.does)}</td>
									<td data-label="Key arguments">{@render inlines(tool.args)}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				<p class="section-note"><code>*</code> = required.</p>
				<p class="section-body">
					Card descriptions are rich-text HTML. draw.io SVG and XML in a description are replaced
					with a short placeholder unless <code>include_diagrams</code> is true.
					<strong>There is no dedicated diagram tool.</strong>
				</p>
			</section>

			<section class="doc-section" id="troubleshooting">
				<h2 class="section-title">Troubleshooting</h2>
				<div class="table-scroll">
					<table class="data-table">
						<caption class="sr-only">MCP troubleshooting</caption>
						<thead>
							<tr>
								<th scope="col">Symptom</th>
								<th scope="col">Fix</th>
							</tr>
						</thead>
						<tbody>
							{#each troubleshooting as row (row.id)}
								<tr>
									<th scope="row">{@render inlines(row.symptom)}</th>
									<td data-label="Fix">{@render inlines(row.fix)}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				<aside class="security-note">
					<span class="note-kicker">Security</span>
					<p>
						Your API key can read, edit and delete every card in your account. Keep it out of public
						repos, use env vars in committed files, and revoke it in Settings if it leaks.
					</p>
				</aside>
				<p class="section-body">
					<code>/mcp/message</code> is session-scoped (the <code>sessionId</code> from the authenticated
					SSE connection). OAuth is not supported. Streamable HTTP is not offered yet.
				</p>
			</section>
		</div>
	</main>

	<p class="sr-only" aria-live="polite">
		{#if copiedId}Copied{/if}
	</p>

	<footer class="shell-footer">
		<PublicFooter current="/docs" />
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
		gap: 0.75rem;
		flex-wrap: wrap;
		min-width: 0;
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
		min-width: 0;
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
		transition: color 0.2s;

		&:hover {
			color: var(--aura-secondary-40);
		}

		&[aria-current='page'] {
			color: var(--aura-secondary-60);
			font: var(--aura-default-semibold);
		}
	}

	.nav-signup,
	.cta,
	.copy-btn {
		background: var(--aura-light-secondary-60);
		color: var(--aura-white-smoke);
		border-radius: 0.5rem;
		font: var(--aura-default-semibold);
		text-decoration: none;
	}

	.nav-signup {
		padding: 0.5rem 1.25rem;
	}

	.cta {
		display: inline-flex;
		align-items: center;
		padding: 0.55rem 1rem;
	}

	.nav-signup:hover,
	.cta:hover,
	.copy-btn:hover {
		filter: brightness(1.08);
	}

	.docs-main {
		flex: 1;
		padding: 7rem 1.5rem 5rem;
		max-width: 52rem;
		margin: 0 auto;
		width: 100%;
		min-width: 0;
		box-sizing: border-box;
	}

	.docs-hero {
		margin-bottom: 3rem;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.hero-title {
		font: var(--aura-display2);
		color: var(--aura-secondary-60);
		line-height: 1.15;
		text-wrap: balance;
	}

	.hero-lede {
		margin: 0;
		font: var(--aura-default-regular);
		color: var(--aura-font-color);
		font-size: 1.125rem;
		line-height: 1.6;
	}

	.facts,
	.section-body,
	.section-note {
		font: var(--aura-default-regular);
		color: var(--aura-font-color);
		line-height: 1.7;

		strong {
			color: var(--aura-font-color);
		}

		code {
			font-family: ui-monospace, monospace;
			font-size: 0.875em;
			background: color-mix(in srgb, var(--aura-secondary-40) 10%, transparent);
			padding: 0.1em 0.4em;
			border-radius: 0.25rem;
			overflow-wrap: anywhere;
		}
	}

	.facts {
		margin: 0;
	}

	.section-note {
		font-size: 0.875rem;
		margin: 0;
	}

	.docs-content {
		display: flex;
		flex-direction: column;
		gap: 3rem;
		min-width: 0;
	}

	.doc-section {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		min-width: 0;
		scroll-margin-top: 6.5rem;
	}

	.section-title {
		font: var(--aura-h3);
		color: var(--aura-secondary-60);
		margin: 0;
	}

	.beta-label {
		font: var(--aura-default-semibold);
		font-size: 0.85rem;
		color: var(--aura-font-color);
	}

	.doc-card {
		background: var(--aura-container-background);
		border: 1px solid var(--aura-container-border-color);
		border-radius: 0.75rem;
		padding: 1.25rem 1.35rem;
	}

	.section-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.85rem 1.25rem;
		margin: 0;
	}

	.text-link,
	.inline-link {
		color: var(--aura-informational-50);
		overflow-wrap: anywhere;
	}

	.jump-nav {
		margin: 0 0 1.5rem;
	}

	.jump-list {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		list-style: none;
		padding: 0;
		margin: 0;

		a {
			display: inline-block;
			padding: 0.4rem 0.8rem;
			border-radius: 999px;
			border: 1px solid var(--aura-container-border-color);
			background: var(--aura-container-background);
			text-decoration: none;
			color: var(--aura-informational-50);
			font: var(--aura-default-semibold);
			font-size: 0.875rem;

			&:hover {
				background: color-mix(in srgb, var(--aura-secondary-40) 10%, transparent);
			}
		}
	}

	.snippet {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		min-width: 0;
		max-width: 100%;
	}

	.snippet-bar,
	.prompt-actions {
		display: flex;
		justify-content: flex-end;
		align-items: center;
		gap: 0.75rem;
	}

	.snippet-bar {
		justify-content: space-between;
	}

	.snippet-label {
		font-family: ui-monospace, monospace;
		font-size: 0.8rem;
		color: var(--aura-tertiary-60);
	}

	.copy-btn {
		font-size: 0.8rem;
		border: none;
		padding: 0.35rem 0.7rem;
		cursor: pointer;

		&.copied {
			filter: brightness(1.15);
		}
	}

	:global(.code-block) {
		width: 100%;
		min-width: 0;
		max-width: 100%;
		box-sizing: border-box;
		overflow-x: auto;
		background: var(--aura-container-background);
		color: var(--aura-font-color);
	}

	:global(.code-block) pre {
		font-family: ui-monospace, monospace;
		font-size: 0.8125rem;
		line-height: 1.6;
		padding: 1.25rem 1.5rem;
		min-width: 0;
		overflow-x: auto;
		color: var(--aura-font-color);
		margin: 0;
		text-align: left;
		white-space: pre;
	}

	:global(.code-block) pre code {
		font-family: inherit;
		font-size: inherit;
		background: none;
		padding: 0;
		color: inherit;
	}

	.platform-paths {
		display: flex;
		flex-direction: column;
		border: 1px solid var(--aura-container-border-color);
		border-radius: 0.5rem;
		overflow: hidden;
	}

	.platform-row {
		display: flex;
		align-items: baseline;
		gap: 1.5rem;
		padding: 0.75rem 1.25rem;
		border-bottom: 1px solid var(--aura-container-border-color);

		&:last-child {
			border-bottom: none;
		}

		&:nth-child(even) {
			background: color-mix(in srgb, var(--aura-secondary-40) 4%, transparent);
		}
	}

	.platform-name {
		font: var(--aura-default-semibold);
		color: var(--aura-font-color);
		min-width: 5rem;
		flex-shrink: 0;
	}

	.platform-path {
		font-family: ui-monospace, monospace;
		font-size: 0.875rem;
		color: var(--aura-tertiary-60);
		overflow-wrap: anywhere;
	}

	.table-scroll {
		min-width: 0;
		max-width: 100%;
		overflow-x: auto;
		background: var(--aura-container-background);
		border: 1px solid var(--aura-container-border-color);
		border-radius: 0.5rem;
	}

	.data-table {
		width: 100%;
		border-collapse: collapse;

		th,
		td {
			text-align: left;
			vertical-align: top;
			padding: 0.75rem 1rem;
			border-bottom: 1px solid var(--aura-container-border-color);
			font: var(--aura-default-regular);
			color: var(--aura-font-color);
			line-height: 1.5;
		}

		th[scope='row'] {
			width: 22%;
		}

		th[scope='row'] code {
			white-space: nowrap;
		}

		thead th {
			font: var(--aura-default-semibold);
			color: var(--aura-font-color);
			background: color-mix(in srgb, var(--aura-secondary-40) 8%, transparent);
		}

		tbody tr:last-child th,
		tbody tr:last-child td {
			border-bottom: none;
		}

		tbody tr:nth-child(even) {
			background: color-mix(in srgb, var(--aura-secondary-40) 4%, transparent);
		}

		th[scope='row'] {
			color: var(--aura-font-color);
			font: var(--aura-default-semibold);
		}

		code {
			font-family: ui-monospace, monospace;
			font-size: 0.85em;
			color: var(--aura-secondary-60);
		}
	}

	.community-note,
	.tip,
	.security-note {
		margin: 0;
		padding: 0.85rem 1rem;
		border-radius: 0.5rem;
		border: 1px solid var(--aura-container-border-color);
		background: var(--aura-container-background);
		color: var(--aura-font-color);
		line-height: 1.55;
		font: var(--aura-default-regular);
	}

	.security-note p {
		margin: 0;
	}

	.note-kicker {
		display: block;
		font: var(--aura-default-semibold);
		color: var(--aura-secondary-60);
		font-size: 0.75rem;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		margin-bottom: 0.25rem;
	}

	.test-prompt {
		margin: 0;
		padding: 1rem 1.25rem;
		border-left: 3px solid var(--aura-secondary-60);
		background: var(--aura-container-background);
		color: var(--aura-font-color);

		p {
			margin: 0;
			font: var(--aura-default-regular);
			line-height: 1.6;
		}
	}

	.shell-footer {
		padding: 1.5rem;
		border-top: 1px solid var(--aura-container-border-color);
		color: var(--aura-font-color);
		font-size: 0.85rem;
		background: var(--aura-background);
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
	button:focus-visible {
		outline: 2px solid var(--aura-secondary-40);
		outline-offset: 2px;
	}

	@media (prefers-color-scheme: dark) {
		.jump-list a {
			background: var(--aura-background);
		}

		.doc-card .text-link,
		.table-scroll a {
			color: #66c7ff;
		}
	}

	@media (max-width: 720px) {
		.nav-content {
			padding: 0.75rem 0.85rem;
		}

		.nav-logo {
			font-size: 1.05rem;
			line-height: 1.2;
		}

		.nav-links {
			gap: 0.25rem;
		}

		.nav-link,
		.nav-signup {
			padding: 0.4rem 0.55rem;
			font-size: 0.8rem;
		}

		.docs-main {
			padding: 6.5rem 1rem 3rem;
		}

		.hero-title {
			font-size: 1.7rem;
		}

		.platform-row {
			flex-direction: column;
			gap: 0.25rem;
		}

		.data-table thead {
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

		.data-table,
		.data-table tbody,
		.data-table tr,
		.data-table th,
		.data-table td {
			display: block;
			width: auto;
		}

		.data-table tr {
			padding: 0.85rem 1rem;
			border-bottom: 1px solid var(--aura-container-border-color);

			&:last-child {
				border-bottom: none;
			}
		}

		.data-table th,
		.data-table td {
			border-bottom: none;
			padding: 0.15rem 0;
		}

		.data-table th[scope='row'] {
			width: auto;
		}

		.data-table th[scope='row'] code {
			white-space: normal;
		}

		.data-table td[data-label]::before {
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
