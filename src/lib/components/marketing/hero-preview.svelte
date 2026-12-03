<script lang="ts">
	const slides = [
		{
			id: 'board',
			label: 'Board',
			caption: 'A four-column kanban board with projects, tags, and drag and drop.'
		},
		{
			id: 'diagram',
			label: 'Diagram',
			caption: 'A draw.io diagram saved inside the Auth flow card.'
		},
		{
			id: 'assistant',
			label: 'Assistant',
			caption: 'An assistant using MCP moves a card, and the board updates.'
		}
	] as const;

	let index = $state(0);
	let paused = $state(false);
	let reduceMotion = $state(false);

	$effect(() => {
		const media = window.matchMedia('(prefers-reduced-motion: reduce)');
		reduceMotion = media.matches;

		const onChange = () => {
			reduceMotion = media.matches;
		};

		media.addEventListener('change', onChange);
		return () => media.removeEventListener('change', onChange);
	});

	$effect(() => {
		if (paused || reduceMotion) return;

		const id = setInterval(() => {
			index = (index + 1) % slides.length;
		}, 5500);

		return () => clearInterval(id);
	});

	const pause = () => {
		paused = true;
	};

	const resume = (event: MouseEvent | FocusEvent) => {
		const root = event.currentTarget;
		const next = event instanceof FocusEvent ? event.relatedTarget : null;

		if (root instanceof Node && next instanceof Node && root.contains(next)) return;
		paused = false;
	};

	const select = (next: number) => {
		index = (next + slides.length) % slides.length;
		paused = true;
		queueMicrotask(() => document.getElementById(`preview-tab-${index}`)?.focus());
	};

	const onTabKey = (event: KeyboardEvent, current: number) => {
		const key = event.key;
		if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(key)) return;

		event.preventDefault();
		if (key === 'ArrowRight') select(current + 1);
		else if (key === 'ArrowLeft') select(current - 1);
		else if (key === 'Home') select(0);
		else select(slides.length - 1);
	};
</script>

<figure
	class="stage"
	onmouseenter={pause}
	onmouseleave={resume}
	onfocusin={pause}
	onfocusout={resume}
>
	<div
		class="window"
		role="region"
		aria-roledescription="carousel"
		aria-label="BoardBuddy product preview"
	>
		<div class="window-bar">
			<span class="traffic" aria-hidden="true"><i></i><i></i><i></i></span>
			<span class="window-url">boardbuddy.cloud/app</span>
		</div>

		<div class="viewport">
			{#each slides as slide, i (slide.id)}
				<div
					class={['slide', { active: index === i }]}
					id="preview-panel-{i}"
					role="tabpanel"
					aria-labelledby="preview-tab-{i}"
					aria-hidden={index !== i}
					inert={index !== i}
				>
					{#if slide.id === 'board'}
						<div class="board">
							<div class="col">
								<h3>Backlog <span>2</span></h3>
								<p class="project">Project · Website</p>
								<article>
									<strong>Landing copy</strong><span class="tag">note</span>
								</article>
								<article>
									<strong>Pricing page</strong><span class="tag">task</span>
								</article>
							</div>
							<div class="col">
								<h3>To Do <span>1</span></h3>
								<article>
									<strong>Trial banner</strong><span class="tag">task</span>
								</article>
							</div>
							<div class="col">
								<h3>In Progress <span>1</span></h3>
								<article class="lifted">
									<strong>Auth flow</strong><span class="tag">feature</span>
								</article>
							</div>
							<div class="col">
								<h3>Done <span>1</span></h3>
								<article class="slot">Drop here</article>
								<article>
									<strong>Signup</strong><span class="tag">done</span>
								</article>
							</div>
						</div>
					{:else if slide.id === 'diagram'}
						<div class="editor">
							<div class="toolbar" aria-hidden="true">
								<span>Select</span>
								<span>Shape</span>
								<span>Arrow</span>
								<span class="grow"></span>
								<span>100%</span>
							</div>
							<div class="canvas">
								<svg viewBox="0 0 280 150" role="img" aria-label="Auth flow drawn in draw.io">
									<rect x="90" y="6" width="100" height="30" rx="8" />
									<text x="140" y="26">Browser</text>
									<line x1="140" y1="36" x2="140" y2="52" />
									<rect x="90" y="54" width="100" height="30" rx="8" />
									<text x="140" y="74">API</text>
									<line x1="100" y1="84" x2="68" y2="108" />
									<line x1="180" y1="84" x2="212" y2="108" />
									<rect x="16" y="110" width="92" height="30" rx="8" />
									<text x="62" y="130">Session</text>
									<rect x="172" y="110" width="92" height="30" rx="8" />
									<text x="218" y="130">Mongo</text>
								</svg>
							</div>
							<p class="saved">Saved on the Auth flow card</p>
						</div>
					{:else}
						<div class="assistant">
							<div class="prompt">
								<span>Claude Code · MCP</span>
								<p>Move “Auth flow” to Done and start “Rotate signing keys”.</p>
							</div>
							<div class="board compact">
								<div class="col">
									<h3>To Do <span>1</span></h3>
									<article>
										<strong>Trial banner</strong><span class="tag">task</span>
									</article>
								</div>
								<div class="col">
									<h3>In Progress <span>1</span></h3>
									<article class="fresh">
										<strong>Rotate keys</strong><span class="tag">new</span>
									</article>
								</div>
								<div class="col">
									<h3>Done <span>1</span></h3>
									<article class="fresh">
										<strong>Auth flow</strong><span class="tag">moved</span>
									</article>
								</div>
							</div>
						</div>
					{/if}
				</div>
			{/each}
		</div>
	</div>

	<div class="controls">
		<button
			type="button"
			class="step"
			aria-label="Previous preview"
			onclick={() => select(index - 1)}
		>
			<span aria-hidden="true">‹</span>
		</button>
		<div class="tabs" role="tablist" aria-label="Preview slides">
			{#each slides as slide, i (slide.id)}
				<button
					type="button"
					class="tab"
					role="tab"
					id="preview-tab-{i}"
					aria-controls="preview-panel-{i}"
					aria-selected={index === i}
					tabindex={index === i ? 0 : -1}
					onclick={() => select(i)}
					onkeydown={(event) => onTabKey(event, i)}
				>
					{slide.label}
				</button>
			{/each}
		</div>
		<button type="button" class="step" aria-label="Next preview" onclick={() => select(index + 1)}>
			<span aria-hidden="true">›</span>
		</button>
	</div>
	<figcaption aria-live="polite">{slides[index].caption}</figcaption>
</figure>

<style lang="scss">
	.stage {
		margin: 0;
	}

	.window {
		background: var(--hero-panel);
		border: 1px solid var(--hero-line);
		border-radius: 1rem;
		box-shadow:
			0 24px 60px var(--hero-shadow),
			0 2px 8px var(--hero-shadow);
		overflow: hidden;
	}

	.window-bar {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		padding: 0.6rem 0.75rem;
		background: var(--hero-bar);
		border-bottom: 1px solid var(--hero-line);
	}

	.traffic {
		display: flex;
		gap: 0.35rem;

		i {
			width: 0.55rem;
			height: 0.55rem;
			border-radius: 50%;
			background: #ff5f57;

			&:nth-child(2) {
				background: #febc2e;
			}
			&:nth-child(3) {
				background: #28c840;
			}
		}
	}

	.window-url {
		flex: 1;
		padding: 0.18rem 0.55rem;
		border-radius: 0.4rem;
		background: var(--hero-panel);
		color: var(--hero-faint);
		font-size: 0.75rem;
	}

	.viewport {
		position: relative;
		height: 20.5rem;
		background: var(--hero-canvas);
	}

	.slide {
		position: absolute;
		inset: 0;
		opacity: 0;
		visibility: hidden;
		padding: 0.7rem;
		box-sizing: border-box;
	}

	.slide.active {
		opacity: 1;
		visibility: visible;
	}

	@media (prefers-reduced-motion: no-preference) {
		.slide {
			transition: opacity 0.28s ease;
		}
	}

	.board,
	.board.compact {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 0.4rem;
		height: 100%;
	}

	.board.compact {
		grid-template-columns: repeat(3, minmax(0, 1fr));
		height: auto;
		flex: 1;
	}

	.col {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		min-width: 0;

		h3 {
			display: flex;
			justify-content: space-between;
			margin: 0;
			color: var(--hero-muted);
			font-size: 0.62rem;
			letter-spacing: 0.03em;
			text-transform: uppercase;
		}
	}

	.project {
		margin: 0;
		color: var(--hero-blue);
		font-size: 0.62rem;
		font-weight: 600;
	}

	article {
		padding: 0.4rem 0.42rem;
		border: 1px solid var(--hero-line);
		border-radius: 0.45rem;
		background: var(--hero-panel);

		strong,
		.tag {
			display: block;
		}

		strong {
			color: var(--hero-ink);
			font-size: 0.74rem;
			font-weight: 600;
		}
	}

	.tag {
		width: fit-content;
		margin-top: 0.28rem;
		padding: 0.05rem 0.32rem;
		border-radius: 999px;
		background: var(--hero-blue-soft);
		color: var(--hero-blue);
		font-size: 0.6rem;
		font-weight: 600;
	}

	.lifted {
		transform: translateY(-4px) rotate(-1.5deg);
		box-shadow: 0 10px 18px var(--hero-shadow);
		border-color: var(--hero-blue);
	}

	.slot {
		border-style: dashed;
		color: var(--hero-faint);
		font-size: 0.68rem;
		text-align: center;
		background: transparent;
	}

	.fresh {
		border-color: var(--hero-blue);
		box-shadow: 0 0 0 2px var(--hero-blue-soft);
	}

	.editor,
	.assistant {
		display: flex;
		flex-direction: column;
		height: 100%;
		gap: 0.45rem;
	}

	.toolbar,
	.prompt {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0.35rem 0.45rem;
		border: 1px solid var(--hero-line);
		border-radius: 0.45rem;
		background: var(--hero-panel);
		color: var(--hero-muted);
		font-size: 0.68rem;
		font-weight: 600;
	}

	.toolbar span,
	.prompt span {
		padding: 0.12rem 0.35rem;
		border-radius: 0.3rem;
		background: var(--hero-blue-soft);
		color: var(--hero-blue);
	}

	.grow {
		flex: 1;
		background: transparent !important;
	}

	.canvas {
		flex: 1;
		display: grid;
		place-items: center;
		border: 1px solid var(--hero-line);
		border-radius: 0.55rem;
		background:
			linear-gradient(var(--hero-grid-line) 1px, transparent 1px),
			linear-gradient(90deg, var(--hero-grid-line) 1px, transparent 1px), var(--hero-panel);
		background-size: 16px 16px;
		padding: 0.4rem;
	}

	.canvas svg {
		width: min(100%, 18rem);
		height: auto;

		rect {
			fill: var(--hero-blue-soft);
			stroke: var(--hero-blue);
			stroke-width: 1.4;
		}

		line {
			stroke: var(--hero-blue);
			stroke-width: 1.5;
		}

		text {
			fill: var(--hero-ink);
			font-size: 12px;
			font-weight: 600;
			text-anchor: middle;
		}
	}

	.saved,
	.prompt p,
	figcaption {
		margin: 0;
		color: var(--hero-soft);
		font-size: 0.75rem;
	}

	.prompt {
		align-items: flex-start;
		flex-direction: column;
	}

	.prompt p {
		color: var(--hero-ink);
		font-size: 0.82rem;
		line-height: 1.35;
	}

	.controls {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.45rem;
		margin-top: 0.65rem;
	}

	.step,
	.tab {
		border: 1px solid var(--hero-line);
		background: var(--hero-panel);
		color: var(--hero-ink);
		cursor: pointer;
	}

	.step {
		width: 2rem;
		height: 2rem;
		border-radius: 999px;
		font-size: 1.25rem;
		line-height: 1;
	}

	.tabs {
		display: flex;
		gap: 0.35rem;
	}

	.tab {
		padding: 0.35rem 0.65rem;
		border-radius: 999px;
		font: var(--aura-default-semibold);
		font-size: 0.75rem;
	}

	.tab[aria-selected='true'] {
		background: var(--hero-blue);
		border-color: var(--hero-blue);
		color: #fff;
	}

	.step:hover,
	.tab:hover,
	.step:focus-visible,
	.tab:focus-visible {
		border-color: var(--hero-blue);
		outline: 2px solid var(--hero-blue);
		outline-offset: 2px;
	}

	figcaption {
		margin-top: 0.45rem;
		text-align: center;
	}

	@media (max-width: 640px) {
		.viewport {
			height: 17.5rem;
		}

		.col h3 {
			font-size: 0.52rem;
			letter-spacing: 0;
		}

		article strong {
			font-size: 0.66rem;
		}

		.board {
			gap: 0.28rem;
		}
	}
</style>
