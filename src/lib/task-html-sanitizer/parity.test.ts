// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { sanitizeHtml as sanitizeInBrowser } from './browser';
import { sanitizeHtml as sanitizeOnServer } from './server';

const CASES: Record<string, string> = {
	'quill formatting':
		'<p>Hello <strong>bold</strong> <em>italic</em> <u>under</u> <s>strike</s><br></p><h1>Title</h1>',
	'quill lists':
		'<ol><li data-list="bullet"><span class="ql-ui" contenteditable="false"></span>item</li><li data-list="ordered" class="ql-indent-1">step</li><li data-list="evil">x</li></ol>',
	'code block':
		'<div class="ql-code-block-container" spellcheck="false"><div class="ql-code-block" data-language="typescript">const x: Array&lt;string&gt;</div></div>',
	'safe and unsafe links':
		'<p><a href="https://example.com" target="_blank">ok</a> <a href="javascript:alert(1)" target="_blank">bad</a> <a href="mailto:a@b.co" target="_top">mail</a></p>',
	'draw.io diagram':
		'<img class="drawio-diagram" src="data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=" data-drawio="PG14RmlsZT48L214RmlsZT4=">',
	'unsafe images':
		'<img src="javascript:alert(1)" onerror="alert(1)"><img class="evil" src="//evil.example/x.png" data-drawio="<x>">',
	'scripts and raw-text tags':
		'<p>a<script>alert(1)</script>b<style>p{}</style>c<title>t</title>d<svg><g/></svg>e</p>',
	'disallowed wrappers keep their text':
		'<form><p>inside <b onclick="x()">form</b></p></form><iframe src="https://x">gone</iframe>',
	'classes filtered':
		'<p class="ql-align-center evil drawio-diagram">c</p><span class="nope">s</span>',
	'entities and comparisons': '<p>a &lt; b &amp;&amp; c &gt; d "quoted" \'single\'</p>'
};

describe('browser and server sanitizers', () => {
	for (const [name, html] of Object.entries(CASES)) {
		it(`agree on ${name}`, () => {
			expect(sanitizeOnServer(html)).toBe(sanitizeInBrowser(html));
		});
	}
});
