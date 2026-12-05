<script lang="ts">
	const year = new Date().getFullYear();
</script>

<p class="public-footer">
	<span>&copy; {year} BoardBuddy</span>
	<span aria-hidden="true">·</span>
	<span>Built by Benjamin Knox</span>
	<span aria-hidden="true">·</span>
	<a href="/pricing">Pricing</a>
	<span aria-hidden="true">·</span>
	<a href="/docs">Docs</a>
	<span aria-hidden="true">·</span>
	<a href="/privacy">Privacy</a>
	<span aria-hidden="true">·</span>
	<a href="/terms">Terms</a>
	<span aria-hidden="true">·</span>
	<a href="mailto:ben@knoxes.email">ben@knoxes.email</a>
	<span aria-hidden="true">·</span>
	<a href="https://knox.pro" target="_blank" rel="noopener noreferrer">knox.pro</a>
	<span aria-hidden="true">·</span>
	<a href="https://github.com/awenovations/boardbuddy" target="_blank" rel="noopener noreferrer"
		>GitHub</a
	>
</p>

<style lang="scss">
	.public-footer {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		align-items: center;
		gap: 0.35rem 0.45rem;
		margin: 0;
		text-align: center;
		line-height: 1.5;
	}

	a {
		color: inherit;
		text-decoration: underline;
		text-underline-offset: 0.15em;

		&:hover {
			opacity: 0.85;
		}
	}
</style>
