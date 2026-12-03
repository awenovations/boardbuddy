<script lang="ts">
	import { PRICE_COMPARISON_AS_OF, PRICE_ROWS } from '$lib/marketing/copy';
</script>

<section class="comparison" aria-labelledby="price-comparison-heading">
	<div class="inner">
		<h2 id="price-comparison-heading">$30 once. Not $10 a month. Not $8 a seat.</h2>
		<p class="sub">
			Most boards that talk to AI agents bill every month. BoardBuddy is a one-time $30 for the solo
			developer who just wants a board, diagrams and an MCP server.
		</p>

		<div class="cards">
			<article>
				<h3>Subscriptions add up</h3>
				<p>
					Tickhatch Pro is $10/month. Plane Pro is $8 per user per month (and draw.io is a
					Pro-and-up add-on). Linear's paid plans are $10–$16 per user per month. BoardBuddy is $30,
					once. Prices as of {PRICE_COMPARISON_AS_OF}.
				</p>
			</article>
			<article>
				<h3>Zero Docker, zero maintenance</h3>
				<p>
					Self-hosting an open-source board means a server, a database, upgrades and backups.
					BoardBuddy is hosted: sign up, generate a key, done.
				</p>
			</article>
			<article>
				<h3>Diagrams that stay put</h3>
				<p>
					draw.io's own MCP server draws diagrams in your chat and then forgets them (it's stateless
					by design). In BoardBuddy, diagrams live on the card, next to the task, behind one URL and
					one Bearer token.
				</p>
			</article>
		</div>

		<div class="table-wrap">
			<table>
				<caption>
					Public list prices as of {PRICE_COMPARISON_AS_OF}. These are different products.
				</caption>
				<thead>
					<tr>
						<th scope="col">Tool</th>
						<th scope="col">Price (list, USD)</th>
						<th scope="col">Notes</th>
					</tr>
				</thead>
				<tbody>
					{#each PRICE_ROWS as row (row.tool)}
						<tr>
							<th scope="row">{row.tool}</th>
							<td>{row.price}</td>
							<td>{row.notes}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		<p class="math">
			3 months of Tickhatch Pro monthly is $30. 4 months of Plane Pro monthly for one user is $32. 1
			year of Linear Basic for one user is $120. BoardBuddy is $30, once.
		</p>
		<p class="footnote">
			Comparison uses public list prices as of {PRICE_COMPARISON_AS_OF}. These are different
			products: Linear and Plane are built for teams; BoardBuddy is built for a solo developer and
			their AI agent. Tickhatch Free, Plane Free and Linear Free exist.
		</p>
		<p class="tradeoff">
			What you give up for $30: no team seats, no scoped or read-only API tokens, no GitHub
			integration, no export button yet.
		</p>
	</div>
</section>

<style lang="scss">
	.comparison {
		padding: 4rem 1.5rem;
	}

	.inner {
		max-width: 80rem;
		margin: 0 auto;
	}

	h2 {
		font: var(--aura-display2);
		color: var(--aura-secondary-40);
		text-align: center;
		margin: 0 0 1rem;
	}

	.sub,
	.math,
	.footnote,
	.tradeoff {
		max-width: 46rem;
		margin: 0 auto 1.5rem;
		text-align: center;
		color: var(--aura-tertiary-60);
		line-height: 1.6;
	}

	.cards {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 1.25rem;
		margin-bottom: 2rem;
	}

	article {
		border: 1px solid var(--aura-container-border-color);
		border-radius: 0.75rem;
		padding: 1.25rem;
		background: var(--aura-container-background);

		h3 {
			font: var(--aura-h3);
			margin: 0 0 0.75rem;
			font-size: 1.15rem;
		}

		p {
			margin: 0;
			color: var(--aura-tertiary-60);
			line-height: 1.55;
		}
	}

	.table-wrap {
		overflow-x: auto;
		margin-bottom: 1.5rem;
	}

	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.95rem;
	}

	caption {
		caption-side: bottom;
		padding-top: 0.75rem;
		color: var(--aura-tertiary-50);
		text-align: left;
	}

	th,
	td {
		border-bottom: 1px solid var(--aura-container-border-color);
		padding: 0.75rem;
		text-align: left;
		vertical-align: top;
	}

	.footnote,
	.tradeoff {
		font-size: 0.9rem;
	}

	@media (max-width: 800px) {
		.cards {
			grid-template-columns: 1fr;
		}
	}
</style>
