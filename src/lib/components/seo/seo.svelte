<script lang="ts">
	import { page } from '$app/state';
	import { absoluteAssetUrl, canonicalUrl } from '$lib/seo/site';
	import { jsonLdScriptTag } from '$lib/seo/jsonld';

	type SeoType = 'website' | 'article';

	let {
		title,
		description,
		path,
		image = '/og-image.png',
		noindex = false,
		type = 'website',
		jsonLd
	}: {
		title: string;
		description: string;
		path?: string;
		image?: string;
		noindex?: boolean;
		type?: SeoType;
		jsonLd?: Record<string, unknown>[];
	} = $props();

	const robots = $derived(noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large');
	const canonical = $derived(canonicalUrl(path ?? page.url.pathname));
	const imageUrl = $derived(absoluteAssetUrl(image));
	const jsonLdHtml = $derived((jsonLd ?? []).map((entry) => jsonLdScriptTag(entry)).join(''));
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={canonical} />
	<meta name="robots" content={robots} />
	<meta property="og:site_name" content="BoardBuddy" />
	<meta property="og:type" content={type} />
	<meta property="og:url" content={canonical} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:image" content={imageUrl} />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta
		property="og:image:alt"
		content="BoardBuddy simple kanban board with draw.io diagrams built in"
	/>
	<meta property="og:locale" content="en_US" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content={imageUrl} />
	{#if jsonLdHtml}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- JSON-LD is serialized with `<` escaped -->
		{@html jsonLdHtml}
	{/if}
</svelte:head>
