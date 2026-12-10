import sanitize from 'sanitize-html';
import { ALLOWED_ATTR, ALLOWED_TAGS, DROP_WITH_CONTENTS, lockDownAttributes } from './policy';

/*
 * Server sanitizer: sanitize-html parses with htmlparser2 and needs no DOM.
 * Do not swap in DOMPurify or jsdom here: jsdom loads undici, which replaces Node's global
 * fetch dispatcher and breaks requests that set Content-Length (Google sign-in via arctic).
 */

const OPTIONS: sanitize.IOptions = {
	allowedTags: ALLOWED_TAGS,
	allowedAttributes: { '*': ALLOWED_ATTR },
	// lockDownAttributes decides which URLs are safe; these only stop sanitize-html dropping them.
	allowedSchemes: ['http', 'https', 'mailto', 'tel', 'sms'],
	allowedSchemesByTag: { img: ['http', 'https', 'data'] },
	allowProtocolRelative: false,
	disallowedTagsMode: 'discard',
	nonTextTags: DROP_WITH_CONTENTS,
	selfClosing: ['br', 'img'],
	transformTags: {
		'*': (tagName, attribs) => ({
			tagName,
			attribs: lockDownAttributes(tagName.toLowerCase(), attribs)
		})
	}
};

export function sanitizeHtml(html: string): string {
	// Write void tags as `<br>` like DOMPurify, so server and browser output match.
	// Safe: sanitize-html escapes `>` in text and attribute values, so ` />` only ends a tag.
	return sanitize(html, OPTIONS).replace(/ \/>/g, '>');
}
