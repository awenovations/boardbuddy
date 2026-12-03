import { describe, expect, it } from 'vitest';
import { jsonLdScriptTag, serializeJsonLd } from './jsonld';

describe('serializeJsonLd', () => {
	it('escapes < so a value cannot close the script tag', () => {
		const serialized = serializeJsonLd({
			html: '</script><script>alert(1)</script>'
		});

		expect(serialized).not.toContain('<');
		expect(serialized).toContain('\\u003c');
		expect(JSON.parse(serialized)).toEqual({
			html: '</script><script>alert(1)</script>'
		});
	});

	it('wraps the escaped payload in a JSON-LD script tag', () => {
		const tag = jsonLdScriptTag({ name: 'BoardBuddy <beta>' });
		expect(tag.startsWith('<script type="application/ld+json">')).toBe(true);
		expect(tag.endsWith('</script>')).toBe(true);
		expect(tag).not.toContain('BoardBuddy <beta>');
		expect(tag).toContain('BoardBuddy \\u003cbeta>');
	});
});
