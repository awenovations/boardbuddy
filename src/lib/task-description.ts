import DOMPurify from 'isomorphic-dompurify';

/**
 * Quill documents and draw.io embeds are stored as HTML that starts with one of
 * these tags. Anything else (MCP plain text, Markdown, a bare `<title>` or
 * `<script>`) is escaped so the characters stay visible and the HTML parser
 * never sees a raw tag.
 */
const RICH_HTML_START = /^<(?:p|div|h[1-6]|ol|ul|blockquote|pre|img)\b/i;

const ALLOWED_TAGS = [
	'p',
	'br',
	'strong',
	'b',
	'em',
	'i',
	'u',
	's',
	'strike',
	'sub',
	'sup',
	'h1',
	'h2',
	'h3',
	'h4',
	'h5',
	'h6',
	'ol',
	'ul',
	'li',
	'blockquote',
	'pre',
	'code',
	'a',
	'img',
	'span',
	'div'
];

const ALLOWED_ATTR = [
	'class',
	'href',
	'rel',
	'target',
	'src',
	'alt',
	'width',
	'height',
	'data-drawio',
	'data-list',
	'data-language',
	'spellcheck',
	'contenteditable'
];

const SAFE_CLASS = /^(?:ql-[\w-]+|drawio-diagram)$/;
const SAFE_LIST = new Set(['bullet', 'ordered', 'checked', 'unchecked']);
const SAFE_DRAWIO = /^[A-Za-z0-9+/=]+$/;
const SAFE_LANGUAGE = /^[\w+-]{1,32}$/;

const PURIFY_CONFIG = {
	ALLOWED_TAGS,
	ALLOWED_ATTR,
	ALLOW_DATA_ATTR: false,
	ALLOW_ARIA_ATTR: false,
	// Tags whose raw text would swallow the rest of the document if left unclosed.
	FORBID_TAGS: [
		'script',
		'style',
		'iframe',
		'object',
		'embed',
		'form',
		'input',
		'textarea',
		'title',
		'svg',
		'math',
		'link',
		'meta',
		'base',
		'head',
		'html',
		'body',
		'noscript',
		'noembed',
		'xmp'
	]
};

function isSafeImgSrc(src: string): boolean {
	if (/[\s"'<>]/.test(src) || src.length > 5_000_000) return false;
	if (/^https?:\/\//i.test(src)) return true;
	if (/^data:image\/(?:png|jpe?g|gif|webp|svg\+xml)(?:[;,])/i.test(src)) return true;
	// Quill keeps site-relative paths when their resolved protocol is http(s).
	if (/^\/(?!\/)/.test(src) || /^\.\.?\//.test(src)) return true;
	return false;
}

function isSafeHref(href: string): boolean {
	if (/[\s"'<>]/.test(href)) return false;
	return /^(?:https?:\/\/|mailto:|tel:|sms:)/i.test(href);
}

function lockDownAttributes(node: Element): void {
	if (node.hasAttribute('class')) {
		const kept = (node.getAttribute('class') || '')
			.split(/\s+/)
			.filter((cls) => SAFE_CLASS.test(cls));
		if (kept.length) node.setAttribute('class', kept.join(' '));
		else node.removeAttribute('class');
	}

	if (node.tagName === 'A') {
		const href = node.getAttribute('href') || '';
		if (!isSafeHref(href)) {
			node.removeAttribute('href');
			node.removeAttribute('target');
		} else {
			node.setAttribute('rel', 'noopener noreferrer');
			if (node.getAttribute('target') !== '_blank') node.removeAttribute('target');
		}
	}

	if (node.tagName === 'IMG') {
		const src = node.getAttribute('src') || '';
		if (!isSafeImgSrc(src)) node.removeAttribute('src');

		const classes = (node.getAttribute('class') || '').split(/\s+/);
		const drawio = node.getAttribute('data-drawio') || '';
		if (!classes.includes('drawio-diagram') || !SAFE_DRAWIO.test(drawio)) {
			node.removeAttribute('data-drawio');
		}
	}

	if (node.tagName === 'LI') {
		const list = node.getAttribute('data-list');
		if (list && !SAFE_LIST.has(list)) node.removeAttribute('data-list');
	}

	if (node.hasAttribute('data-language')) {
		const language = node.getAttribute('data-language') || '';
		if (!SAFE_LANGUAGE.test(language)) node.removeAttribute('data-language');
	}

	if (node.hasAttribute('contenteditable') && node.getAttribute('contenteditable') !== 'false') {
		node.removeAttribute('contenteditable');
	}

	if (node.hasAttribute('spellcheck') && node.getAttribute('spellcheck') !== 'false') {
		node.removeAttribute('spellcheck');
	}
}

let hooksReady = false;

function ensureHooks(): void {
	if (hooksReady) return;
	hooksReady = true;
	DOMPurify.addHook('afterSanitizeAttributes', (node) => {
		if (node.nodeType !== 1) return;
		lockDownAttributes(node);
	});
}

ensureHooks();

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
	return String(DOMPurify.sanitize(html, PURIFY_CONFIG)).trim();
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
