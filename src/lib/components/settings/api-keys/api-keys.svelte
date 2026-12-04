<script lang="ts">
	import { onMount } from 'svelte';
	import Button from '@awenovations/aura/button.svelte';
	import TextField from '@awenovations/aura/text-field.svelte';
	import { showToast } from '@awenovations/aura/toast.store';

	let { user } = $props();

	interface ApiKey {
		id: string;
		name: string;
		prefix: string | null;
		created_at: number;
		last_used: number | null;
	}

	let keys = $state<ApiKey[]>([]);
	let loading = $state(true);
	let refreshing = $state(false);
	let newKeyName = $state('');
	let creating = $state(false);
	let newlyCreatedKey = $state<string | null>(null);
	let copied = $state(false);
	let revokingId = $state<string | null>(null);

	const busy = $derived(loading || refreshing || creating || revokingId !== null);

	const loadKeys = async (initial = false) => {
		if (initial) loading = true;
		else refreshing = true;

		try {
			const res = await fetch(`/api/user/${user._id}/api-keys`);
			if (res.ok) keys = await res.json();
			else showToast({ severity: 'error', message: 'Failed to load API keys' });
		} finally {
			loading = false;
			refreshing = false;
		}
	};

	onMount(() => {
		loadKeys(true);
	});

	const createKey = async () => {
		if (!newKeyName.trim() || creating) return;
		creating = true;

		try {
			const res = await fetch(`/api/user/${user._id}/api-keys`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ name: newKeyName.trim() })
			});

			if (res.ok) {
				const data = await res.json();
				newlyCreatedKey = data.key;
				newKeyName = '';
				await loadKeys();
			} else {
				showToast({ severity: 'error', message: 'Failed to create API key' });
			}
		} finally {
			creating = false;
		}
	};

	const revokeKey = async (keyId: string) => {
		if (revokingId) return;
		revokingId = keyId;

		try {
			const res = await fetch(`/api/user/${user._id}/api-keys`, {
				method: 'DELETE',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ key_id: keyId })
			});

			if (res.ok) {
				keys = keys.filter((k) => k.id !== keyId);
				showToast({ severity: 'success', message: 'API key revoked' });
			} else {
				showToast({ severity: 'error', message: 'Failed to revoke key' });
			}
		} finally {
			revokingId = null;
		}
	};

	const copyKey = async () => {
		if (!newlyCreatedKey) return;
		await navigator.clipboard.writeText(newlyCreatedKey);
		copied = true;
		setTimeout(() => (copied = false), 2000);
	};

	const formatDate = (ts: number) =>
		new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
</script>

<div class="api-keys" id="mcp-api-keys" aria-busy={busy}>
	<h3>MCP API Keys</h3>

	{#if newlyCreatedKey}
		<div class="new-key-banner">
			<span class="new-key-label">Copy your key — it won't be shown again</span>
			<div class="new-key-row">
				<code class="key-value">{newlyCreatedKey}</code>
				<Button size="small" class="bb-code-copy" onclick={copyKey}>
					{copied ? 'Copied!' : 'Copy'}
				</Button>
			</div>
			<Button size="small" variant="secondary" onclick={() => (newlyCreatedKey = null)}>
				Done
			</Button>
		</div>
	{/if}

	{#if !newlyCreatedKey}
		<form
			onsubmit={(e) => {
				e.preventDefault();
				createKey();
			}}
			class="create-form"
		>
			<TextField
				name="key-name"
				placeholder="Key name (e.g. Claude Desktop)"
				value={newKeyName}
				oninput={(e: Event) => (newKeyName = (e.currentTarget as HTMLInputElement).value)}
			>
				{#snippet label()}<span>New key</span>{/snippet}
			</TextField>
			<Button
				type="submit"
				loading={creating}
				kind="outlined"
				disabled={!newKeyName.trim() || busy}
			>
				Generate
			</Button>
		</form>
	{/if}

	{#if loading}
		<div class="key-loading" role="status" aria-live="polite">
			<span class="spinner" aria-hidden="true"></span>
			<span>Loading API keys</span>
		</div>
	{:else if refreshing || creating}
		<p class="key-status" role="status" aria-live="polite">
			<span class="spinner" aria-hidden="true"></span>
			{creating ? 'Creating key' : 'Updating keys'}
		</p>
	{/if}

	{#if !loading && keys.length === 0}
		<p class="key-status">No API keys yet.</p>
	{:else if keys.length > 0}
		<ul class="key-list">
			{#each keys as key (key.id)}
				<li>
					<span class="key-name">{key.name}</span>
					<span class="key-meta">
						{#if key.prefix}<span class="key-prefix">{key.prefix}…</span>{/if}
						<span>Created {formatDate(key.created_at)}</span>
						{#if key.last_used}<span>Last used {formatDate(key.last_used)}</span>{/if}
					</span>
					<span class="key-action">
						<Button
							size="small"
							kind="outlined"
							variant="danger"
							loading={revokingId === key.id}
							disabled={revokingId !== null && revokingId !== key.id}
							onclick={() => revokeKey(key.id)}
						>
							Revoke
						</Button>
					</span>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style lang="scss">
	:global(button.bb-code-copy) {
		background: var(--aura-light-secondary-50);
		color: var(--aura-white-smoke);
		--text-color: var(--aura-white-smoke);
	}

	.api-keys {
		display: flex;
		flex-direction: column;
		gap: 0.875rem;
		color: var(--aura-font-color);
	}

	.create-form {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.new-key-banner {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		padding: 0.75rem;
		border-radius: 0.5rem;
		background: color-mix(
			in srgb,
			var(--aura-success-40) 12%,
			var(--aura-panel-background, var(--aura-background))
		);
		border: 1px solid
			color-mix(in srgb, var(--aura-success-60) 45%, var(--aura-container-border-color));
	}

	.new-key-label {
		font: var(--aura-default-regular);
		font-size: 0.75rem;
		color: var(--aura-success-60);
	}

	.new-key-row {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.key-value {
		flex: 1;
		font-size: 0.75rem;
		font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--aura-font-color);
	}

	.key-list {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		list-style: none;
		padding: 0;
		margin: 0;
	}

	li {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		grid-template-areas:
			'name action'
			'meta meta';
		column-gap: 0.75rem;
		row-gap: 0.25rem;
		align-items: center;
	}

	.key-name {
		grid-area: name;
		font: var(--aura-default-regular);
		font-size: 0.875rem;
		color: var(--aura-font-color);
	}

	.key-action {
		grid-area: action;
	}

	.key-meta {
		grid-area: meta;
		display: flex;
		flex-wrap: nowrap;
		align-items: baseline;
		font: var(--aura-default-regular);
		font-size: 0.75rem;
		line-height: 1.4;
		color: var(--aura-label-text-color);
	}

	.key-meta > :not(:first-child)::before {
		content: '·';
		margin: 0 0.4rem;
		color: var(--aura-label-text-color);
	}

	.key-prefix {
		font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
		font-size: 0.75rem;
		font-weight: 600;
		letter-spacing: 0;
		color: var(--aura-font-color);
		min-width: 9ch;
	}

	.key-loading,
	.key-status {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin: 0;
		min-height: 2.75rem;
		font: var(--aura-default-regular);
		font-size: 0.875rem;
		color: var(--aura-label-text-color);
	}

	.spinner {
		width: 1rem;
		height: 1rem;
		flex: none;
		border: 2px solid var(--aura-container-border-color);
		border-top-color: var(--aura-font-color);
		border-radius: 50%;
		animation: spin 0.7s linear infinite;
	}

	.api-keys :global(.aura-button) {
		color: var(--aura-font-color);
	}

	.key-action :global(.aura-button) {
		color: var(--aura-error-60);
		outline-color: var(--aura-error-60);
	}

	@media (max-width: 30rem) {
		.api-keys :global(.aura-button) {
			min-height: 2.75rem;
			min-width: 2.75rem;
		}

		li {
			grid-template-columns: 1fr;
			grid-template-areas:
				'name'
				'meta'
				'action';
		}

		.key-meta {
			flex-wrap: wrap;
		}

		.key-action :global(.aura-button) {
			width: 100%;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.spinner {
			animation: none;
			border-top-color: var(--aura-container-border-color);
		}
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
</style>
