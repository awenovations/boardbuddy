import { sanitizeHtml } from '#task-html-sanitizer';

/**
 * Quill documents and draw.io embeds are stored as HTML that starts with one of
 * these tags. Anything else (MCP plain text, Markdown, a bare `<title>` or
 * `<script>`) is escaped so the characters stay visible and the HTML parser
 * never sees a raw tag.
 */
const RICH_HTML_START = /^<(?:p|div|h[1-6]|ol|ul|blockquote|pre|img)\b/i;

/** Escape text so it can be inserted into HTML as character data. */
export function escapeHtml(text: string): string {
	return text
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

/**
 * Sanitize HTML that is already Quill / draw.io markup.
 * The result is a fragment safe to pass to `{@html}` or `innerHTML` on server and client.
 */
export function sanitizeTaskHtml(html: string): string {
	if (!html) return '';
	return sanitizeHtml(html).trim();
}

/**
 * Turn MCP plain text or Markdown into HTML.
 * Tags such as `<title>`, `<script>`, `<svelte:head>`, and TypeScript generics are escaped
 * and rendered as text. Blank lines become paragraphs and single newlines become breaks.
 * Markdown syntax is left literal so code samples are not rewritten.
 */
export function plainTextToTaskHtml(text: string): string {
	const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\0/g, '').trim();
	if (!normalized) return '';

	const html = normalized
		.split(/\n{2,}/)
		.map(
			(paragraph) =>
				`<p>${paragraph
					.split('\n')
					.map((line) => escapeHtml(line))
					.join('<br>')}</p>`
		)
		.join('');

	return sanitizeTaskHtml(html);
}

/**
 * Prepare a stored task description for `{@html}` / `innerHTML`.
 * Rich-text documents are sanitized in place. Plain text and Markdown are escaped first
 * so a literal tag cannot be parsed as HTML.
 */
export function renderTaskDescription(value: unknown): string {
	if (typeof value !== 'string') return '';
	const trimmed = value.replace(/\0/g, '').trim();
	if (!trimmed) return '';
	if (RICH_HTML_START.test(trimmed)) return sanitizeTaskHtml(value);
	return plainTextToTaskHtml(value);
}
