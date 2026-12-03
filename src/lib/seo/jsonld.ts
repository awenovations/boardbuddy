/**
 * JSON-LD for a script tag. `<` is escaped so a value cannot close the script element.
 * `JSON.parse` still restores the original string because `\u003c` is `<`.
 */
export function serializeJsonLd(value: unknown): string {
	return JSON.stringify(value).replace(/</g, '\\u003c');
}

export function jsonLdScriptTag(value: unknown): string {
	return `<script type="application/ld+json">${serializeJsonLd(value)}</` + 'script>';
}
