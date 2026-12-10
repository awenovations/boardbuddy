/**
 * The one allowlist for task description HTML. The browser sanitizer (DOMPurify) and the
 * server sanitizer (sanitize-html) both apply it, so a description renders the same in both.
 */

export const ALLOWED_TAGS = [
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

export const ALLOWED_ATTR = [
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

/**
 * Elements removed together with everything inside them. Their contents are raw text or
 * foreign markup, so keeping it would show script or style source as visible text.
 * Matches DOMPurify's default FORBID_CONTENTS.
 */
export const DROP_WITH_CONTENTS = [
	'annotation-xml',
	'audio',
	'colgroup',
	'desc',
	'foreignobject',
	'head',
	'iframe',
	'math',
	'mi',
	'mn',
	'mo',
	'ms',
	'mtext',
	'noembed',
	'noframes',
	'noscript',
	'plaintext',
	'script',
	'style',
	'svg',
	'template',
	'thead',
	'title',
	'video',
	'xmp'
];

const SAFE_CLASS = /^(?:ql-[\w-]+|drawio-diagram)$/;
const SAFE_LIST = new Set(['bullet', 'ordered', 'checked', 'unchecked']);
const SAFE_DRAWIO = /^[A-Za-z0-9+/=]+$/;
const SAFE_LANGUAGE = /^[\w+-]{1,32}$/;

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

/**
 * Narrow an allowed element's attributes to safe values.
 * Takes the lowercase tag name and the attributes already on the allowlist; returns the
 * attributes to keep, with `rel` forced onto safe links.
 */
export function lockDownAttributes(
	tag: string,
	attributes: Record<string, string>
): Record<string, string> {
	const attrs = { ...attributes };

	if ('class' in attrs) {
		const kept = attrs.class.split(/\s+/).filter((cls) => SAFE_CLASS.test(cls));
		if (kept.length) attrs.class = kept.join(' ');
		else delete attrs.class;
	}

	if (tag === 'a') {
		if (!isSafeHref(attrs.href ?? '')) {
			delete attrs.href;
			delete attrs.target;
		} else {
			attrs.rel = 'noopener noreferrer';
			if (attrs.target !== '_blank') delete attrs.target;
		}
	}

	if (tag === 'img') {
		if (!isSafeImgSrc(attrs.src ?? '')) delete attrs.src;

		const classes = (attrs.class ?? '').split(/\s+/);
		if (!classes.includes('drawio-diagram') || !SAFE_DRAWIO.test(attrs['data-drawio'] ?? '')) {
			delete attrs['data-drawio'];
		}
	}

	if (tag === 'li' && 'data-list' in attrs && !SAFE_LIST.has(attrs['data-list'])) {
		delete attrs['data-list'];
	}

	if ('data-language' in attrs && !SAFE_LANGUAGE.test(attrs['data-language'])) {
		delete attrs['data-language'];
	}

	if ('contenteditable' in attrs && attrs.contenteditable !== 'false') {
		delete attrs.contenteditable;
	}

	if ('spellcheck' in attrs && attrs.spellcheck !== 'false') {
		delete attrs.spellcheck;
	}

	return attrs;
}
