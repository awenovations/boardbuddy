import { JSDOM } from 'jsdom';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import TaskCard from '$lib/components/task-card/task-card.svelte';
import { renderTaskDescription } from '$lib/task-description';

const QUILL_HTML = [
	'<p>Hello <strong>bold</strong> <em>italic</em> <u>under</u> <s>strike</s></p>',
	'<h1>Title</h1>',
	'<ol>',
	'<li data-list="bullet"><span class="ql-ui" contenteditable="false"></span>item</li>',
	'<li data-list="ordered" class="ql-indent-1"><span class="ql-ui" contenteditable="false"></span>step</li>',
	'</ol>',
	'<blockquote>quote</blockquote>',
	'<div class="ql-code-block-container" spellcheck="false"><div class="ql-code-block">const x: Array&lt;string&gt;</div></div>',
	'<p><a href="https://example.com" rel="noopener noreferrer" target="_blank">link</a></p>',
	'<p class="ql-align-center">centered</p>'
].join('');

const DIAGRAM_SRC =
	'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjwvc3ZnPg==';
const DIAGRAM_XML = 'PG14RmlsZT48L214RmlsZT4=';
const DIAGRAM_HTML = `<img class="drawio-diagram" src="${DIAGRAM_SRC}" data-drawio="${DIAGRAM_XML}">`;

function mountDescription(description: string) {
	const safe = renderTaskDescription(description);
	const dom = new JSDOM(
		`<!doctype html><html><body><div id="board"><div id="backlog"><span class="card-body">${safe}</span></div><div id="in-progress">In Progress</div><div id="done">Done</div></div></body></html>`,
		{ runScripts: 'dangerously' }
	);
	const document = dom.window.document;
	return {
		safe,
		dom,
		backlog: document.getElementById('backlog')!,
		inProgress: document.getElementById('in-progress'),
		done: document.getElementById('done')
	};
}

function expectBoardIntact(description: string) {
	const view = mountDescription(description);
	expect(view.inProgress?.textContent).toBe('In Progress');
	expect(view.done?.textContent).toBe('Done');
	expect(view.backlog.querySelector('script')).toBeNull();
	expect(view.backlog.querySelector('title')).toBeNull();
	expect(view.backlog.getElementsByTagName('svelte:head').length).toBe(0);
	expect(view.backlog.querySelector('[onerror]')).toBeNull();
	expect(view.backlog.querySelector('[onclick]')).toBeNull();
	expect(view.dom.window.xss).toBeUndefined();
	return view;
}

describe('renderTaskDescription', () => {
	it('escapes unclosed title, script, and svelte:head so the board stays intact', () => {
		const samples = [
			'<title>broken',
			'<script>window.xss=1</script>visible',
			'<script>window.xss=1',
			'<svelte:head><title>x</title><script>window.xss=1</script></svelte:head>rest',
			'<!-- <script>window.xss=1</script> --> after',
			'</span></div><script>window.xss=1</script><div id="in-progress">stolen</div>',
			'Fix the <title> tag, <script> tag, and <svelte:head> plus Array<string>'
		];

		for (const sample of samples) {
			const view = expectBoardIntact(sample);
			expect(view.backlog.textContent).toContain('<');
		}
	});

	it('renders literal tags, generics, and comparisons as text', () => {
		const view = expectBoardIntact(
			'Use <title>, <script>, and <svelte:head>.\nconst xs: Array<string> = [];\na < b'
		);

		expect(view.backlog.textContent).toContain('<title>');
		expect(view.backlog.textContent).toContain('<script>');
		expect(view.backlog.textContent).toContain('<svelte:head>');
		expect(view.backlog.textContent).toContain('Array<string>');
		expect(view.backlog.textContent).toContain('a < b');
		expect(view.safe).toContain('<br>');
		expect(view.safe).not.toMatch(/<(script|title|svelte:head)\b/i);
	});

	it('preserves paragraph breaks from plain text and Markdown', () => {
		const safe = renderTaskDescription('## Notes\n\n`Array<string>`\n\n**not executed** <script>');
		expect(safe.startsWith('<p>')).toBe(true);
		expect(safe).toContain('</p><p>');
		const view = expectBoardIntact('## Notes\n\n`Array<string>`');
		expect(view.backlog.textContent).toContain('## Notes');
		expect(view.backlog.textContent).toContain('`Array<string>`');
	});

	it('strips active content from stored rich text without dropping the following columns', () => {
		const view = expectBoardIntact(
			'<p>hello</p><script>window.xss=1</script><img src="x" onerror="window.xss=1"><a href="javascript:alert(1)">click</a><p onclick="window.xss=1">tail <title>open'
		);

		expect(view.backlog.textContent).toContain('hello');
		expect(view.backlog.textContent).toContain('click');
		expect(view.backlog.querySelector('a')?.getAttribute('href')).toBeNull();
		expect(view.backlog.querySelector('img')?.getAttribute('src')).toBeNull();
	});

	it('preserves Quill formatting', () => {
		const safe = renderTaskDescription(QUILL_HTML);
		const view = expectBoardIntact(QUILL_HTML);
		const root = view.backlog;

		expect(root.querySelector('strong')?.textContent).toBe('bold');
		expect(root.querySelector('em')?.textContent).toBe('italic');
		expect(root.querySelector('u')?.textContent).toBe('under');
		expect(root.querySelector('s')?.textContent).toBe('strike');
		expect(root.querySelector('h1')?.textContent).toBe('Title');
		expect(root.querySelector('li[data-list="bullet"]')?.textContent).toContain('item');
		expect(root.querySelector('li[data-list="ordered"]')?.className).toContain('ql-indent-1');
		expect(root.querySelector('span.ql-ui')?.getAttribute('contenteditable')).toBe('false');
		expect(root.querySelector('blockquote')?.textContent).toBe('quote');
		expect(root.querySelector('.ql-code-block')?.textContent).toContain('Array<string>');
		expect(root.querySelector('.ql-code-block-container')?.getAttribute('spellcheck')).toBe(
			'false'
		);
		expect(root.querySelector('a')?.getAttribute('href')).toBe('https://example.com');
		expect(root.querySelector('a')?.getAttribute('rel')).toBe('noopener noreferrer');
		expect(root.querySelector('a')?.getAttribute('target')).toBe('_blank');
		expect(root.querySelector('.ql-align-center')?.textContent).toBe('centered');
		expect(safe).not.toContain('contenteditable="true"');
	});

	it('preserves draw.io diagram embeds', () => {
		const view = expectBoardIntact(`<p>Diagram</p>${DIAGRAM_HTML}`);
		const image = view.backlog.querySelector('img.drawio-diagram');

		expect(image?.getAttribute('src')).toBe(DIAGRAM_SRC);
		expect(image?.getAttribute('data-drawio')).toBe(DIAGRAM_XML);
		expect(view.backlog.textContent).toContain('Diagram');

		const imageOnly = expectBoardIntact(DIAGRAM_HTML);
		expect(imageOnly.backlog.querySelector('img.drawio-diagram')?.getAttribute('src')).toBe(
			DIAGRAM_SRC
		);
	});

	it('drops diagram metadata that is not base64 and blocks unsafe image URLs', () => {
		const view = expectBoardIntact(
			'<img class="drawio-diagram" src="javascript:alert(1)" data-drawio="&lt;script&gt;">'
		);
		const image = view.backlog.querySelector('img');
		expect(image?.getAttribute('src')).toBeNull();
		expect(image?.getAttribute('data-drawio')).toBeNull();
	});

	it('is idempotent for plain text and rich text', () => {
		const plain = 'See <script> and Array<string>\n\nnext';
		const once = renderTaskDescription(plain);
		expect(renderTaskDescription(once)).toBe(once);
		expect(renderTaskDescription(QUILL_HTML + DIAGRAM_HTML)).toBe(
			renderTaskDescription(renderTaskDescription(QUILL_HTML + DIAGRAM_HTML))
		);
	});

	it('returns an empty string for blank values', () => {
		expect(renderTaskDescription('')).toBe('');
		expect(renderTaskDescription('   \n')).toBe('');
		expect(renderTaskDescription(null)).toBe('');
		expect(renderTaskDescription(undefined)).toBe('');
	});
});

describe('task card SSR', () => {
	it('keeps markup after the card when the description contains unclosed tags', async () => {
		const noop = () => {};
		const malicious = await render(TaskCard, {
			props: {
				id: 'broken',
				title: 'Broken',
				body: '<title>unclosed <script>window.xss=1</script> <svelte:head>',
				assignee: 'Ada',
				column: 'Backlog',
				handleEditTask: noop,
				handleOpenTask: noop,
				handleOpenProject: noop
			}
		});
		const formatted = await render(TaskCard, {
			props: {
				id: 'formatted',
				title: 'Formatted',
				body: `<p>Hello <strong>bold</strong></p>${DIAGRAM_HTML}`,
				assignee: 'Ada',
				column: 'Done',
				handleEditTask: noop,
				handleOpenTask: noop,
				handleOpenProject: noop
			}
		});

		const dom = new JSDOM(
			`<!doctype html><html><body>${malicious.body}${formatted.body}<section id="in-progress">In Progress</section><section id="done">Done</section></body></html>`,
			{ runScripts: 'dangerously' }
		);
		const document = dom.window.document;

		expect(document.getElementById('in-progress')?.textContent).toBe('In Progress');
		expect(document.getElementById('done')?.textContent).toBe('Done');
		expect(document.body.textContent).toContain('Broken');
		expect(document.body.textContent).toContain('<title>');
		expect(document.body.textContent).toContain('<script>');
		expect(document.body.textContent).toContain('<svelte:head>');
		expect(document.body.textContent).toContain('bold');
		expect(document.querySelector('script')).toBeNull();
		expect(document.querySelector('title')).toBeNull();
		expect(document.getElementsByTagName('svelte:head').length).toBe(0);
		expect(document.querySelector('img.drawio-diagram')?.getAttribute('src')).toBe(DIAGRAM_SRC);
		expect(document.querySelector('img.drawio-diagram')?.getAttribute('data-drawio')).toBe(
			DIAGRAM_XML
		);
		expect(dom.window.xss).toBeUndefined();
	});
});
