<script lang="ts">
	import Seo from '$lib/components/seo/seo.svelte';

	let { children } = $props();
</script>

<Seo
	title="Confirm your BoardBuddy email"
	description="Confirm your email address to finish creating your BoardBuddy account."
	noindex
/>

{@render children?.()}
