<script lang="ts">
	import boardLight from '$lib/assets/screenshot.svg';
	import boardDark from '$lib/assets/screenshot-dark.svg';

	const slides = [
		{
			id: 'board',
			label: 'Board',
			caption: 'The BoardBuddy board: Backlog, To Do, In Progress, and Done.'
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
	let playing = $state(true);
	let reduceMotion = $state(false);
	let announced = $state(false);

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
		if (paused || reduceMotion || !playing) return;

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
		announced = true;
		paused = true;
		queueMicrotask(() => document.getElementById(`preview-tab-${index}`)?.focus());
	};

	const togglePlay = () => {
		playing = !playing;
		announced = true;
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
						<picture class="board-shot">
							<source media="(prefers-color-scheme: dark)" srcset={boardDark} />
							<img
								src={boardLight}
								width="1028"
								height="748"
								alt="BoardBuddy kanban board with Backlog, To Do, In Progress, and Done"
							/>
						</picture>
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
		<button type="button" class="play" aria-pressed={!playing} onclick={togglePlay}>
			{playing ? 'Pause' : 'Play'}
		</button>
	</div>
	<figcaption
		aria-live={playing && !paused && !reduceMotion ? 'off' : announced ? 'polite' : 'off'}
	>
		{slides[index].caption}
	</figcaption>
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

	.slide:has(.board-shot) {
		padding: 0;
	}

	@media (prefers-reduced-motion: no-preference) {
		.slide {
			transition: opacity 0.28s ease;
		}
	}

	.board-shot {
		display: block;
		height: 100%;
		background: #f5f5f5;
	}

	.board-shot img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: contain;
		object-position: center;
		background: #f5f5f5;
	}

	@media (prefers-color-scheme: dark) {
		.board-shot,
		.board-shot img {
			background: #1f1f1f;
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
		flex-wrap: wrap;
		gap: 0.45rem;
		margin-top: 0.65rem;
	}

	.step,
	.tab,
	.play {
		border: 1px solid var(--hero-line);
		background: var(--hero-panel);
		color: var(--hero-ink);
		cursor: pointer;
	}

	.step,
	.play {
		min-width: 2.75rem;
		min-height: 2.75rem;
		border-radius: 999px;
	}

	.step {
		width: 2.75rem;
		height: 2.75rem;
		font-size: 1.35rem;
		line-height: 1;
	}

	.play {
		padding: 0 0.9rem;
		font: var(--aura-default-semibold);
	}

	.tabs {
		display: flex;
		gap: 0.35rem;
	}

	.tab {
		min-height: 2.75rem;
		padding: 0.45rem 0.85rem;
		border-radius: 999px;
		font: var(--aura-default-semibold);
		font-size: 0.8rem;
	}

	.tab[aria-selected='true'] {
		background: var(--aura-light-secondary-60);
		border-color: var(--aura-light-secondary-60);
		color: var(--aura-white-smoke);
	}

	.step:hover,
	.tab:hover,
	.play:hover,
	.step:focus-visible,
	.tab:focus-visible,
	.play:focus-visible {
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
