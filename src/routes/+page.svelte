<script lang="ts">
	import { page } from '$app/stores';
	import Landing from '$lib/components/landing/landing.svelte';
	import Seo from '$lib/components/seo/seo.svelte';
	import { organizationLd, softwareApplicationLd, websiteLd } from '$lib/seo/schema';
</script>

<Seo
	title="BoardBuddy — Simple Kanban Board with draw.io Diagrams | $30 Once"
	description="Browser-based kanban board with built-in draw.io diagrams and an MCP server for Claude Code and Cursor. 3-day free trial, no card. $30 one-time, yours for life."
	path="/"
	jsonLd={[softwareApplicationLd, websiteLd, organizationLd]}
/>

<Landing user={$page.data.user} />
