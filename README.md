# BoardBuddy

**BoardBuddy (boardbuddy.cloud) is a simple browser kanban board with built-in draw.io diagrams and an MCP server, so your AI assistant can manage your tasks.**

[**Start the free trial at boardbuddy.cloud &rarr;**](https://boardbuddy.cloud) &nbsp;·&nbsp; [Pricing](https://boardbuddy.cloud/pricing) &nbsp;·&nbsp; [MCP docs](https://boardbuddy.cloud/docs)

**3-day free trial, no credit card. Then $30 one-time for lifetime access. No subscription.**

![BoardBuddy kanban board](./screenshot.png)

## What you get

- **Kanban that stays simple** — drag-and-drop columns (Backlog, To Do, In Progress, Done), unlimited tasks, nested projects. Built for scrum calls and straightforward workflows.
- **Diagrams built in** — create and edit draw.io diagrams right in your browser, next to your tasks.
- **MCP server for AI assistants** — connect Claude Code, Claude Desktop, Cursor, or any MCP client with an API key. Eight tools: `list_columns`, `list_tasks`, `create_task`, `update_task`, `delete_task`, `move_tasks`, `get_project`, and `get_user_profile`.
- **Works in your browser** — nothing to install.

## Use the hosted version (recommended)

1. Sign up at **[boardbuddy.cloud](https://boardbuddy.cloud)** (Google, Apple, or email). The 3-day trial needs no credit card.
2. Keep it forever for a **one-time $30** — see [pricing](https://boardbuddy.cloud/pricing).

## Connect your AI assistant (MCP)

1. In BoardBuddy, open **Settings** (top right) &rarr; **MCP API Keys** &rarr; **Generate**. Copy the key — it is shown once.
2. Add the server to your client. The live endpoint is `https://boardbuddy.cloud/mcp/sse` (SSE).

**Claude Code**

`"type": "sse"` is required. Claude Code treats a JSON entry that has a `url` and no `type` as stdio and skips it.

```bash
claude mcp add --transport sse boardbuddy https://boardbuddy.cloud/mcp/sse \
  --header "Authorization: Bearer YOUR_API_KEY_HERE"
```

Or add this to `.mcp.json`:

```json
{
	"mcpServers": {
		"boardbuddy": {
			"type": "sse",
			"url": "https://boardbuddy.cloud/mcp/sse",
			"headers": { "Authorization": "Bearer YOUR_API_KEY_HERE" }
		}
	}
}
```

**Cursor** (`~/.cursor/mcp.json` or `.cursor/mcp.json`)

Cursor does not use a `type` field. Do not paste the Claude Code JSON here.

```json
{
	"mcpServers": {
		"boardbuddy": {
			"url": "https://boardbuddy.cloud/mcp/sse",
			"headers": { "Authorization": "Bearer YOUR_API_KEY_HERE" }
		}
	}
}
```

**Claude Desktop**

Uses `npx mcp-remote` (Node.js required). There is no space between `Authorization:` and `Bearer`. Add this to the Claude Desktop config, then restart Claude Desktop:

- macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Linux: `~/.config/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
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
}
```

Then ask your assistant things like _"List my To Do tasks"_, _"Create a task 'Write release notes' in To Do"_ or _"Move task X to Done"_.

Endpoint: `https://boardbuddy.cloud/mcp/sse` (SSE). Parameter details also live in [`mcp/README.md`](./mcp/README.md) · [boardbuddy.cloud/docs](https://boardbuddy.cloud/docs).

### Available tools (8)

Board columns are exactly: `Backlog`, `To Do`, `In Progress`, `Done`. IDs are UUID strings (`_id`). Required parameters are marked below.

- `list_columns` — Returns the exact column names available on the board. Call this before creating or moving tasks. No parameters.
- `list_tasks` — List your tasks. Optionally filter by project, column, or root-level only. Parameters: `project_id` (string), `column` (one of the four column names), `root_only` (boolean), `include_diagrams` (boolean, default false), `summary` (boolean, default false), `include_description` (boolean), `limit` (integer, minimum 1, default 50). The payload includes `total` and `truncated`.
- `create_task` — Create a task or project card in a given column. Set `card_type` to `project` for a project container. Required: `title`, `column`. Optional: `description`, `assignee`, `type` (label, for example `bug` or `feature`), `card_type` (`task` or `project`), `project_id` (parent project).
- `update_task` — Update any fields on an existing task. Pass `order` of `-1` to append to the end of the column and renumber. Required: `id`. Optional: `title`, `description`, `assignee`, `type`, `column`, `order` (number), `card_type`, `project_id` (string or null).
- `delete_task` — Delete a task. Returns an error if it is a project that still has child tasks. Required: `id`.
- `move_tasks` — Move one or more tasks to a new column and/or reorder them. Required: `tasks`, an array of at least one object. Each object requires `_id`, `column`, and `order`.
- `get_project` — Get a project card and its child tasks. Required: `project_id`. Optional: `include_diagrams`, `summary`, `include_description`, `limit` (children default to 50). The payload includes `total` and `truncated`.
- `get_user_profile` — Get your BoardBuddy profile. No parameters.

Tools operate only on the authenticated user's own board. Diagrams (draw.io) are created and edited in the BoardBuddy web app, not through MCP. Task reads omit diagram SVG and draw.io XML unless `include_diagrams` is true.

## Self-hosting

BoardBuddy is open source under the [MIT License](./LICENSE) — you can run your own copy for free. The hosted service at boardbuddy.cloud is the paid, zero-setup option ($30 one-time after the 3-day trial) that funds development.

**Tech stack:** SvelteKit, MongoDB, Keycloak + OAuth (Google, Apple), draw.io (embedded), MCP SDK.

### Prerequisites

- Node.js 22 (the Dockerfile uses `node:22.23.5-alpine`)
- MongoDB on `localhost:27017`. `docker compose -f database/docker-compose.yaml up -d` starts MongoDB and Redis. The MongoDB service sets `MONGO_INITDB_ROOT_USERNAME` to `root` and `MONGO_INITDB_ROOT_PASSWORD` to `rootpassword`, which turns authentication on. The sample `MONGODB_URI` below assumes auth is off; with this compose file use `mongodb://root:rootpassword@localhost:27017/board-buddy?authSource=admin`. The app does not connect to Redis.
- Keycloak on `localhost:8080` with a realm named `boardbuddy`

### Environment

Create a `.env` file in the repo root:

```env
# --- Database ---
MONGODB_URI=mongodb://localhost:27017/board-buddy

# --- Google OAuth (localhost) ---
AUTH_GOOGLE_ID=<from console.cloud.google.com>
AUTH_GOOGLE_SECRET=<from console.cloud.google.com>
AUTH_GOOGLE_CALLBACK="http://localhost:5173/signin/providers/google/callback"

# --- Apple OAuth (only needed for Sign in with Apple; any value works locally) ---
# APPLE_CLIENT_SECRET is not read. The app builds the client secret from
# APPLE_TEAM_ID, APPLE_KEY_ID, and APPLE_PRIVATE_KEY (src/lib/server/apple.ts).
APPLE_CLIENT_ID=<from apple>
APPLE_CLIENT_SECRET=<from apple>
APPLE_TEAM_ID=<from apple>
APPLE_KEY_ID=<from apple>
APPLE_PRIVATE_KEY=<from apple>
APPLE_REDIRECT_URI=<from apple>

# --- Keycloak (used even when OAuth is used) ---
OAUTH_VALIDATION_URL=http://localhost:8080/auth/realms/boardbuddy/protocol/openid-connect/userinfo
OAUTH_CLIENT_URL=http://localhost:8080/auth/realms/boardbuddy
KEYCLOAK_ADMIN_API=http://localhost:8080/auth/admin/realms/boardbuddy
# KEYCLOAK_REALM is not read. The realm name is the path in the three URLs above.
KEYCLOAK_REALM=boardbuddy
KEYCLOAK_CLIENT_ID=local
KEYCLOAK_CLIENT_SECRET=<your keycloak secret>

# --- Cloudflare Turnstile (required: sign-up is rejected without the secret key) ---
# For local development you can use Cloudflare's documented always-pass test keys:
TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA
PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA

# --- Mailgun (verification and password-reset emails) ---
MAILGUN_API_KEY=<mailgun api key>

# --- Stripe (only for the paywall / lifetime purchase flow) ---
# Webhook signing secret from the Stripe Dashboard endpoint
# https://boardbuddy.cloud/api/stripe/webhook
# (events: payment_intent.succeeded, checkout.session.completed).
STRIPE_SECRET_KEY=<stripe secret key>
STRIPE_PRICE_ID=<stripe price id>
PUBLIC_STRIPE_PUBLISHABLE_KEY=<stripe publishable key>
STRIPE_WEBHOOK_SECRET=<stripe webhook signing secret>
```

Local webhook forwarding:

```bash
stripe listen --forward-to localhost:5173/api/stripe/webhook
```

### Run

```bash
npm install
npm run dev
```

Open <http://localhost:5173>.

### Notes

- Keycloak is used for authentication even when OAuth providers (Google, Apple) are configured.
- Make sure MongoDB and Keycloak are running before starting the dev server.
- Verification and reset emails are sent from `verify@m.boardbuddy.cloud` / `reset@m.boardbuddy.cloud` through the Mailgun domain `m.boardbuddy.cloud` (hard-coded in `src/lib/emails/`); change these to a domain verified in your Mailgun account.
- Each new account gets a 3-day trial; after that `/app` redirects to `/paywall` unless the user's `role` is `lifetime` or `admin`. For a personal self-hosted instance, set `role: "admin"` on your user document in the `users` collection in MongoDB.
- Hosted-service data and the paid plan are separate from self-hosted copies; there is no sync between them.

## Contributing & feedback

Issues and pull requests are welcome. Questions or feedback: ben@knoxes.email.

## License

[MIT](./LICENSE) © Benjamin Knox. The BoardBuddy name and the hosted service at boardbuddy.cloud are operated separately from this repository.
