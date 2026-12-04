/** Escape `<` so a JSON-LD value cannot close the surrounding script tag. */
export function serializeJsonLd(value: unknown): string {
	return JSON.stringify(value).replace(/</g, '\\u003c');
}

export function jsonLdScriptTag(value: unknown): string {
	return `<script type="application/ld+json">${serializeJsonLd(value)}</` + 'script>';
}
