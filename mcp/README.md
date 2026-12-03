# BoardBuddy MCP Server

The BoardBuddy MCP server lets AI assistants manage your tasks and projects. It runs as part of the BoardBuddy web app. You authenticate with an API key generated in your account settings.

Hosted setup for every client: **https://boardbuddy.cloud/docs**

The transport is SSE (legacy HTTP+SSE) at `https://boardbuddy.cloud/mcp/sse`. The server sends `event: endpoint` with `/mcp/message?sessionId=…`, and the client POSTs JSON-RPC there. Streamable HTTP is not offered. OAuth is not supported. Send `Authorization: Bearer YOUR_API_KEY`.

## Generating an API Key

1. Open BoardBuddy and click the settings icon (top right).
2. Scroll to **MCP API Keys**.
3. Enter a name for the key (for example "Claude Code") and click **Generate**.
4. Copy the key immediately. It is shown once.
5. Revoke a key any time from the same screen.

Your API key can read, edit, and delete every card in your account. Keep it out of public repos. Use an environment variable in any file you commit, and revoke the key in Settings if it leaks.

## Configuring Claude Code

`"type": "sse"` is required. Claude Code treats a JSON entry that has a `url` and no `type` as stdio and skips it.

One command:

```bash
claude mcp add --transport sse boardbuddy https://boardbuddy.cloud/mcp/sse \
  --header "Authorization: Bearer YOUR_API_KEY"
```

Or copy `.mcp.json.example` to `.mcp.json`. The example already includes `"type": "sse"`. For a file you might commit, prefer an environment variable:

```json
{
	"mcpServers": {
		"boardbuddy": {
			"type": "sse",
			"url": "https://boardbuddy.cloud/mcp/sse",
			"headers": {
				"Authorization": "Bearer ${BOARDBUDDY_API_KEY}"
			}
		}
	}
}
```

Then `export BOARDBUDDY_API_KEY=YOUR_API_KEY` in your shell profile, restart Claude Code, run `/mcp`, and confirm `boardbuddy` is connected. Add `.mcp.json` to `.gitignore` if you paste the literal key.

`.mcp.json.example` keeps a `_dev_url` hint (`http://localhost:5173/mcp/sse`) for local development. Hosted clients should use `https://boardbuddy.cloud/mcp/sse`.

## Configuring Claude Desktop

Edit the config file, then fully restart Claude Desktop. This uses `npx mcp-remote` (Node.js required). There is no space after `Authorization:`.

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
				"Authorization:Bearer YOUR_API_KEY"
			]
		}
	}
}
```

Do not use a bare `url` + `headers` block for Claude Desktop.

## Other clients

Cursor, Windsurf, VS Code, and a generic SSE table are documented at https://boardbuddy.cloud/docs. Cursor's remote config uses `url` and `headers` with no `"type"` field; do not paste that shape into Claude Code. Windsurf's snippet is a community / beta config because the file path depends on the build.

## Available Tools

Columns are fixed: `Backlog`, `To Do`, `In Progress`, `Done`.

| Tool               | What it does                                                                                                                                  | Key arguments                                                                                                                           |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `list_columns`     | Exact column names: Backlog, To Do, In Progress, Done                                                                                         | none                                                                                                                                    |
| `list_tasks`       | List your cards. Filter by project, column, or root-level only. Diagrams are omitted unless `include_diagrams` is true. Defaults to 50 cards. | `project_id`, `column`, `root_only`, `limit`, `summary`, `include_description`, `include_diagrams`                                      |
| `create_task`      | Create a task or project card in a column                                                                                                     | `title`\*, `column`\*, `description`, `assignee`, `type`, `card_type` (`task`/`project`), `project_id`                                  |
| `update_task`      | Change any field on a card                                                                                                                    | `id`\*, `title`, `description`, `assignee`, `type`, `column`, `order` (`-1` = append to column and renumber), `card_type`, `project_id` |
| `delete_task`      | Delete a card. Blocked if it is a project that still has children                                                                             | `id`\*                                                                                                                                  |
| `move_tasks`       | Move or reorder one or more cards                                                                                                             | `tasks`\*: `[{_id, column, order}]`                                                                                                     |
| `get_project`      | A project card plus all its child tasks. Diagrams are omitted unless `include_diagrams` is true.                                              | `project_id`\*, `include_diagrams`                                                                                                      |
| `get_user_profile` | Your BoardBuddy profile                                                                                                                       | none                                                                                                                                    |

`*` = required.

`list_tasks` returns at most 50 cards unless `limit` is set, and the payload reports `total` and `truncated`. `summary: true` returns id, title, column, order, type, card type, project id, and assignee. Description is omitted in that mode unless `include_description` is true. draw.io SVG and XML in a description are replaced with a short placeholder unless `include_diagrams` is true. There is no dedicated diagram tool.

Ask for column names first (`list_columns`) and filter with `list_tasks` (`column` or `project_id`) before raising `limit`.

## Troubleshooting

**401 Missing API key.** The client is not sending the header. Check spelling: `Authorization`, value `Bearer <key>`.

**401 Invalid API key.** The key is wrong or revoked. Generate a new one in Settings → MCP API Keys.

**402 Trial ended.** The account is past the 72-hour trial and does not have lifetime access. Unlock access at https://boardbuddy.cloud/paywall.

**404 Session not found.** The SSE connection dropped. Restart the MCP client.

**Claude Code ignores the server.** Add `"type": "sse"` to the `.mcp.json` entry, then run `/mcp`.

**Claude Desktop shows nothing.** Check JSON syntax, no space after `Authorization:`, Node.js installed, then restart fully.

**Cannot delete project that contains N item(s).** Use `list_tasks` with the project id, then move or delete the children first.

`/mcp/message` is session-scoped. The `sessionId` comes from the authenticated SSE connection.
