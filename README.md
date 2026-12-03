# BoardBuddy

**BoardBuddy (boardbuddy.cloud) is a simple browser kanban board with built-in draw.io diagrams and an MCP server, so your AI assistant can manage your tasks.**

[**Start the free trial at boardbuddy.cloud &rarr;**](https://boardbuddy.cloud) &nbsp;·&nbsp; [Pricing](https://boardbuddy.cloud/pricing) &nbsp;·&nbsp; [MCP docs](https://boardbuddy.cloud/docs)

**3-day free trial, no credit card. Then $30 one-time for lifetime access. No subscription.**

![BoardBuddy kanban board](./screenshot.png)

## What you get

- **Kanban** — drag-and-drop columns (Backlog, To Do, In Progress, Done), unlimited tasks, nested projects.
- **Diagrams** — create and edit draw.io diagrams in the browser, next to your tasks.
- **MCP** — Claude Code, Claude Desktop, Cursor, or any MCP client, using an API key.

Sign up at [boardbuddy.cloud](https://boardbuddy.cloud) (Google, Apple, or email).

## Connect your AI assistant (MCP)

1. **Settings** (top right) &rarr; **MCP API Keys** &rarr; **Generate**. The key is shown once.
2. Use `https://boardbuddy.cloud/mcp/sse` (SSE).

**Claude Code.** `"type": "sse"` is required. A `url` with no `type` is treated as stdio and skipped.

```bash
claude mcp add --transport sse boardbuddy https://boardbuddy.cloud/mcp/sse \
  --header "Authorization: Bearer YOUR_API_KEY_HERE"
```

`.mcp.json`:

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

**Cursor** (`~/.cursor/mcp.json` or `.cursor/mcp.json`). No `type` field.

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

**Claude Desktop.** `npx mcp-remote` (Node.js). No space after `Authorization:`.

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

Try _"List my To Do tasks"_ or _"Move task X to Done"_. Parameters: [`mcp/README.md`](./mcp/README.md) · [boardbuddy.cloud/docs](https://boardbuddy.cloud/docs).

### Tools

Columns: `Backlog`, `To Do`, `In Progress`, `Done`. IDs are UUID `_id`s. These tools only touch the signed-in user's board. Diagrams are edited in the web app, not through MCP.

- `list_columns` — column names. No parameters.
- `list_tasks` — filter with `project_id`, `column`, `root_only`.
- `create_task` — required `title`, `column`. Optional `description`, `assignee`, `type` (for example `bug`), `card_type` (`task` or `project`), `project_id`.
- `update_task` — required `id`. Optional `title`, `description`, `assignee`, `type`, `column`, `order` (`-1` appends and renumbers), `card_type`, `project_id` (string or null).
- `delete_task` — required `id`. Fails if the project still has children.
- `move_tasks` — required `tasks`: one or more `{ _id, column, order }`.
- `get_project` — required `project_id`.
- `get_user_profile` — no parameters.

`list_tasks` and `get_project` also take `include_diagrams` (default false), `summary` (default false), `include_description` (off when `summary` is true, otherwise on), and `limit` (integer, minimum 1, default 50). Payloads include `total` and `truncated`.

## Self-hosting

[MIT](./LICENSE). A self-hosted copy does not sync with boardbuddy.cloud.

**Stack:** SvelteKit, MongoDB, Keycloak + OAuth (Google, Apple), embedded draw.io, MCP SDK.

### Prerequisites

- Node.js 22 (Dockerfile: `node:22.23.5-alpine`)
- MongoDB on `localhost:27017`. `docker compose -f database/docker-compose.yaml up -d` starts MongoDB (`root` / `rootpassword`, auth on) and Redis (the app does not use Redis). With that file, set `MONGODB_URI=mongodb://root:rootpassword@localhost:27017/board-buddy?authSource=admin`.
- Keycloak on `localhost:8080`, realm `boardbuddy`

### Environment

`.env` in the repo root. Sign-up is rejected without `TURNSTILE_SECRET_KEY`. Apple values can be anything until you use Sign in with Apple; the client secret is built from `APPLE_TEAM_ID`, `APPLE_KEY_ID`, and `APPLE_PRIVATE_KEY`.

```env
MONGODB_URI=mongodb://localhost:27017/board-buddy

AUTH_GOOGLE_ID=<from console.cloud.google.com>
AUTH_GOOGLE_SECRET=<from console.cloud.google.com>
AUTH_GOOGLE_CALLBACK="http://localhost:5173/signin/providers/google/callback"

APPLE_CLIENT_ID=<from apple>
APPLE_TEAM_ID=<from apple>
APPLE_KEY_ID=<from apple>
APPLE_PRIVATE_KEY=<from apple>
APPLE_REDIRECT_URI=<from apple>

OAUTH_VALIDATION_URL=http://localhost:8080/auth/realms/boardbuddy/protocol/openid-connect/userinfo
OAUTH_CLIENT_URL=http://localhost:8080/auth/realms/boardbuddy
KEYCLOAK_ADMIN_API=http://localhost:8080/auth/admin/realms/boardbuddy
KEYCLOAK_CLIENT_ID=local
KEYCLOAK_CLIENT_SECRET=<your keycloak secret>

# Cloudflare always-pass test keys: https://developers.cloudflare.com/turnstile/troubleshooting/testing/
TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA
PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA

MAILGUN_API_KEY=<mailgun api key>

# Webhook https://boardbuddy.cloud/api/stripe/webhook
# Events: payment_intent.succeeded, checkout.session.completed
STRIPE_SECRET_KEY=<stripe secret key>
STRIPE_PRICE_ID=<stripe price id>
PUBLIC_STRIPE_PUBLISHABLE_KEY=<stripe publishable key>
STRIPE_WEBHOOK_SECRET=<stripe webhook signing secret>
```

```bash
stripe listen --forward-to localhost:5173/api/stripe/webhook
```

```bash
npm install
npm run dev
```

Open <http://localhost:5173>. Start MongoDB and Keycloak first. Keycloak is used even when Google or Apple sign-in is configured.

Verification and reset mail is hard-coded from `verify@m.boardbuddy.cloud` and `reset@m.boardbuddy.cloud` on the Mailgun domain `m.boardbuddy.cloud` (`src/lib/emails/`). After 3 days, `/app` redirects to `/paywall` unless `users.role` is `lifetime` or `admin`.

## Contributing

Issues and pull requests are welcome. Feedback: ben@knoxes.email.

## License

[MIT](./LICENSE) © Benjamin Knox. The hosted service at boardbuddy.cloud is operated separately from this repository.
