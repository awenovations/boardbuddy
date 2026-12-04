<script lang="ts">
	import Link from '@awenovations/aura/link.svelte';
	import Icon from '@awenovations/aura/icon.svelte';
	import Panel from '@awenovations/aura/panel.svelte';
	import Dialog from '@awenovations/aura/dialog.svelte';
	import Button from '@awenovations/aura/button.svelte';
	import Tooltip from '@awenovations/aura/tooltip.svelte';
	import { dialogStore } from '$lib/stores/dialog.store';

	import PersonalInfo from '$lib/components/settings/personal-info/personal-info.svelte';
	import DeleteAccount from '$lib/components/settings/delete-account/delete-account.svelte';
	import AccountManagement from '$lib/components/settings/account-management/account-management.svelte';
	import ApiKeys from '$lib/components/settings/api-keys/api-keys.svelte';
	import TrialBanner from '$lib/components/trial-banner/trial-banner.svelte';
	import { tick } from 'svelte';

	let { data, children } = $props();

	const year = new Date().getFullYear();

	let settingsOpen = $state(false);

	const toggleSettings = () => {
		settingsOpen = !settingsOpen;
	};

	const openMcpSettings = async () => {
		settingsOpen = true;
		await tick();
		document.getElementById('mcp-api-keys')?.scrollIntoView({ block: 'nearest' });
	};

	const handleEscapeKeydown = (event) => {
		if (event.key === 'Escape') {
			settingsOpen = false;
		}
	};
</script>

<svelte:window onkeydown={handleEscapeKeydown} />

<div class="wrapper">
	<header>
		<div class="logo">
			<span class="name">BoardBuddy</span>
		</div>

		<form method="POST" action="/signout">
			<div class="right-user-actions">
				<Link href="/docs">Docs</Link>
				<Button
					type="submit"
					kind="outlined"
					variant="secondary"
					size="small"
					data-cy="sign-out"
					class="sign-out">Sign out</Button
				>
				<Tooltip content="Account Settings" placement="bottom-end">
					<Link onclick={toggleSettings}>
						<Icon name="settings" size="large" />
					</Link>
				</Tooltip>
			</div>
		</form>
	</header>

	{#if data?.trial}
		<TrialBanner trial={data.trial} onConnectMcp={openMcpSettings} />
	{/if}

	<div class="app-body">
		{@render children?.()}
	</div>
</div>

{#if data?.user}
	{#if $dialogStore.open}
		<Dialog
			class="floating-dialog"
			confirmText={$dialogStore.confirmText}
			cancelText={$dialogStore.cancelText}
			onCancel={$dialogStore.handleCancel}
			onConfirm={$dialogStore.handleConfirm}>{$dialogStore.message}</Dialog
		>
		<div class="backdrop"></div>
	{/if}

	<Panel width="19vw" open={settingsOpen} class="settings-panel">
		<div class="settings-wrapper">
			<h2>
				Settings
				<Button size="small" onclick={toggleSettings}>Close</Button>
			</h2>
			<PersonalInfo user={data.user} />
			<AccountManagement user={data.user} />
			<ApiKeys user={data.user} />
			<DeleteAccount user={data.user} />
		</div>
	</Panel>
{/if}

<footer>
	<p class="app-footer">
		<span>&copy; {year} BoardBuddy</span>
		<span aria-hidden="true">·</span>
		<a href="/docs">Docs</a>
		<span aria-hidden="true">·</span>
		<a href="mailto:ben@knoxes.email">Support</a>
	</p>
</footer>

<style lang="scss">
	:global(.settings-panel) {
		z-index: 1000;
		max-width: 25.714rem;
	}

	.settings-wrapper {
		padding: 1.5rem;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 1rem;

		width: var(--width);
		white-space: normal;

		:global(.aura-button .content) {
			justify-content: center;
		}

		h2 {
			display: flex;
			justify-content: space-between;
		}
	}

	.wrapper {
		display: flex;
		flex-direction: column;
		padding: 1.875rem 0 5.5rem;
		box-sizing: border-box;
		margin: 0 auto;
		min-width: 71.429rem;
		width: fit-content;
		max-height: 100%;
		gap: 1rem;
		overflow: hidden;
		background: var(--aura-background);
		font: var(--aura-default-regular);
		color: var(--aura-font-color);
		height: 100%;

		header {
			display: flex;
			align-items: self-start;
			justify-content: space-between;
		}
	}

	.app-body {
		flex: 1;
		min-height: 0;
		overflow: auto;
		width: 100%;
	}

	.right-user-actions {
		--aura-link-color: var(--aura-secondary-40);
		display: flex;
		gap: 1.406rem;
		align-items: center;
	}

	:global(.sign-out) {
		margin-right: 0.071rem;
	}

	:global(.logo) {
		color: var(--aura-light-secondary-40);
		display: flex;
		flex-direction: column;

		:global(.name) {
			font: var(--aura-display2);
		}
	}

	:global(.floating-dialog) {
		position: absolute;
		top: 43%;
		left: 50%;
		transform: translateX(-50%);
		z-index: 1001;
	}

	.backdrop {
		position: absolute;
		top: 0;
		left: 0;
		background: rgba(0, 0, 0, 40%);
		backdrop-filter: blur(0.2rem);
		height: 100%;
		width: 100%;
		z-index: 1000;
	}

	footer {
		display: flex;
		justify-content: center;
		align-items: center;
		position: absolute;
		bottom: 0;
		left: 0;
		width: 100%;
		background: var(--aura-background);
		min-height: 2.143rem;
		height: auto;
		z-index: 1000;
		font-size: 8pt;
		padding: 0.35rem 0.75rem;
		border-top: 1px solid var(--aura-container-border-color);
		box-sizing: border-box;

		.app-footer {
			display: flex;
			flex-wrap: nowrap;
			gap: 0.4rem;
			margin: 0;
			white-space: nowrap;
		}

		a {
			color: var(--aura-informational-50);
		}
	}
</style>
