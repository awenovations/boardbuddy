<script lang="ts">
	let { data, form } = $props();
</script>

<svelte:head>
	<title>Unsubscribe from BoardBuddy trial emails</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="page">
	<section class="card">
		<p class="brand">BoardBuddy</p>

		{#if form?.done}
			<h1>You're unsubscribed</h1>
			<p class="copy">We won't send you any more trial tips or reminders.</p>
		{:else if !data.valid}
			<h1>This link doesn't work</h1>
			<p class="copy">{form?.message ?? 'This unsubscribe link is invalid.'}</p>
		{:else}
			<h1>Unsubscribe from trial emails?</h1>
			<p class="copy">
				Unsubscribe {data.masked} from BoardBuddy trial emails? You'll still get account and purchase
				emails (like password resets).
			</p>
			<form method="POST">
				<button type="submit">Unsubscribe</button>
			</form>
		{/if}
	</section>
</main>

<style>
	.page {
		min-height: 100%;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 32px 16px;
		background: #f5f5f5;
		color: #2b2e33;
		font:
			16px/1.6 -apple-system,
			BlinkMacSystemFont,
			'Segoe UI',
			Roboto,
			Helvetica,
			Arial,
			sans-serif;
	}

	.card {
		width: min(100%, 440px);
		background: #ffffff;
		border-radius: 8px;
		padding: 28px 24px;
		box-shadow: 0 8px 28px rgba(20, 24, 33, 0.06);
	}

	.brand {
		margin: 0 0 12px;
		color: #5e78a8;
		font-weight: 600;
		letter-spacing: 0.01em;
	}

	h1 {
		margin: 0 0 12px;
		font-size: 24px;
		line-height: 1.3;
		font-weight: 600;
	}

	.copy {
		margin: 0 0 20px;
	}

	button {
		appearance: none;
		border: 0;
		background: #244789;
		color: #ffffff;
		font: inherit;
		font-weight: 600;
		padding: 12px 22px;
		border-radius: 6px;
		min-height: 44px;
		cursor: pointer;
	}

	@media (max-width: 480px) {
		.card {
			padding: 22px 18px;
		}

		button {
			display: block;
			width: 100%;
		}
	}

	@media (prefers-color-scheme: dark) {
		.page {
			background: #121316;
			color: #e6e7ea;
		}

		.card {
			background: #1c1e22;
			box-shadow: none;
		}

		.brand {
			color: #8aa3d1;
		}

		button {
			background: #8aa3d1;
			color: #10131a;
		}
	}
</style>
