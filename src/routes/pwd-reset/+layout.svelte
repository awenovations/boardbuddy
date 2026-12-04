<script lang="ts">
	import Seo from '$lib/components/seo/seo.svelte';

	let { data, children } = $props();
</script>

<Seo
	title="Reset your BoardBuddy password"
	description="Request a password reset link for your BoardBuddy account."
	noindex
/>

<div class="wrapper">
	{@render children?.()}
</div>

<style>
	.wrapper {
		display: flex;
    justify-content: center;
    flex-direction: column;
		height: 100%;
  }
</style>
