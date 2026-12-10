import DOMPurify from 'dompurify';
import { ALLOWED_ATTR, ALLOWED_TAGS, DROP_WITH_CONTENTS, lockDownAttributes } from './policy';

/*
 * Browser sanitizer: DOMPurify on the page's own DOM.
 * The server uses ./server.ts instead (see "imports" in package.json): DOMPurify needs
 * jsdom there, and jsdom's undici replaces Node's global fetch dispatcher, which broke
 * Google sign-in.
 */

DOMPurify.addHook('afterSanitizeAttributes', (node) => {
	if (node.nodeType !== 1) return;

	const element = node as Element;
	const before = Object.fromEntries(Array.from(element.attributes, (a) => [a.name, a.value]));
	const after = lockDownAttributes(element.tagName.toLowerCase(), before);

	for (const name of Object.keys(before)) {
		if (!(name in after)) element.removeAttribute(name);
	}
	for (const [name, value] of Object.entries(after)) {
		if (before[name] !== value) element.setAttribute(name, value);
	}
});

const CONFIG = {
	ALLOWED_TAGS,
	ALLOWED_ATTR,
	ALLOW_DATA_ATTR: false,
	ALLOW_ARIA_ATTR: false,
	FORBID_CONTENTS: DROP_WITH_CONTENTS
};

export function sanitizeHtml(html: string): string {
	return String(DOMPurify.sanitize(html, CONFIG));
}
