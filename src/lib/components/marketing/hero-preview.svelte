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

	let pointerId: number | null = null;
	let startX = 0;
	let startY = 0;
	let dx = 0;
	let dy = 0;

	const go = (next: number) => {
		index = (next + slides.length) % slides.length;
	};

	const focusTab = (next: number) => {
		go(next);
		queueMicrotask(() => document.getElementById(`preview-tab-${index}`)?.focus());
	};

	const onTabKey = (event: KeyboardEvent, current: number) => {
		const key = event.key;
		if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(key)) return;

		event.preventDefault();
		if (key === 'ArrowRight') focusTab(current + 1);
		else if (key === 'ArrowLeft') focusTab(current - 1);
		else if (key === 'Home') focusTab(0);
		else focusTab(slides.length - 1);
	};

	const trackPointer = (event: PointerEvent) => {
		if (pointerId !== event.pointerId) return;
		dx = event.clientX - startX;
		dy = event.clientY - startY;
	};

	const onPointerDown = (event: PointerEvent) => {
		if (event.pointerType === 'mouse') return;
		const target = event.currentTarget;
		if (!(target instanceof HTMLElement)) return;

		pointerId = event.pointerId;
		startX = event.clientX;
		startY = event.clientY;
		dx = 0;
		dy = 0;
		target.setPointerCapture(event.pointerId);
	};

	const onPointerUp = (event: PointerEvent) => {
		if (pointerId !== event.pointerId) return;
		pointerId = null;

		if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.5) {
			go(index + (dx < 0 ? 1 : -1));
		}
	};

	const onPointerCancel = (event: PointerEvent) => {
		if (pointerId !== event.pointerId) return;
		pointerId = null;
	};
</script>

<figure
	class="stage"
	role="region"
	aria-roledescription="carousel"
	aria-label="BoardBuddy product preview"
>
	<div class="window">
		<div class="window-bar">
			<span class="traffic" aria-hidden="true"><i></i><i></i><i></i></span>
			<span class="window-url">boardbuddy.cloud/app</span>
		</div>

		<div
			class="viewport"
			id="preview-panels"
			role="group"
			aria-live="polite"
			aria-atomic="false"
			onpointerdown={onPointerDown}
			onpointermove={trackPointer}
			onpointerup={onPointerUp}
			onpointercancel={onPointerCancel}
		>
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
						<div
							class="assistant"
							role="img"
							aria-label="An AI assistant moves Auth flow to Done and the BoardBuddy board updates"
						>
							<div class="prompt" aria-hidden="true">
								<span>Claude Code · MCP</span>
								<p>Move “Auth flow” to Done and start “Rotate signing keys”.</p>
							</div>
							<div class="board compact" aria-hidden="true">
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
			aria-label="Previous slide"
			aria-controls="preview-panels"
			onclick={() => go(index - 1)}
		>
			<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
				<path d="M12.5 15l-5-5 5-5" stroke="currentColor" stroke-width="2" fill="none" />
			</svg>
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
					onclick={() => go(i)}
					onkeydown={(event) => onTabKey(event, i)}
				>
					{slide.label}
				</button>
			{/each}
		</div>
		<button
			type="button"
			class="step"
			aria-label="Next slide"
			aria-controls="preview-panels"
			onclick={() => go(index + 1)}
		>
			<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
				<path d="M7.5 5l5 5-5 5" stroke="currentColor" stroke-width="2" fill="none" />
			</svg>
		</button>
	</div>
	<figcaption>{slides[index].caption}</figcaption>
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
		touch-action: pan-y;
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

		.step,
		.tab {
			transition:
				background-color 150ms ease,
				color 150ms ease;
		}

		.step:active {
			transform: scale(0.96);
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

	.board.compact {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.4rem;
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
	.prompt p {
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
		flex-wrap: nowrap;
		gap: 8px;
		margin-top: 12px;
	}

	.step,
	.tab {
		box-sizing: border-box;
		cursor: pointer;
	}

	.step {
		width: 44px;
		height: 44px;
		padding: 0;
		border-radius: 999px;
		border: 1px solid var(--hero-line);
		background: var(--hero-panel);
		color: var(--hero-ink);
		display: grid;
		place-items: center;
	}

	.step svg {
		display: block;
	}

	.tabs {
		display: inline-flex;
		align-items: center;
		box-sizing: border-box;
		padding: 4px;
		gap: 4px;
		border: 1px solid var(--hero-line);
		border-radius: 999px;
		background: var(--hero-panel);
	}

	.tab {
		min-height: 44px;
		min-width: 88px;
		padding: 0 16px;
		border: 0;
		border-radius: 999px;
		font: var(--aura-default-semibold);
		font-size: 14px;
		background: transparent;
		color: var(--hero-soft);
		white-space: nowrap;
	}

	.tab:hover:not([aria-selected='true']) {
		background: var(--hero-blue-soft);
		color: var(--hero-ink);
	}

	.tab[aria-selected='true'] {
		background: #244789;
		color: var(--aura-white-smoke);
	}

	.step:hover {
		border-color: var(--hero-blue);
		background: var(--hero-blue-soft);
		color: var(--hero-blue);
	}

	.step:focus-visible,
	.tab:focus-visible {
		outline: 2px solid var(--hero-blue);
		outline-offset: 2px;
	}

	.step:focus:not(:focus-visible),
	.tab:focus:not(:focus-visible) {
		outline: none;
	}

	@media (prefers-color-scheme: dark) {
		.tab[aria-selected='true'] {
			background: var(--hero-blue);
			color: var(--aura-background);
		}
	}

	figcaption {
		margin: 8px 0 0;
		text-align: center;
		font-size: 14px;
		color: var(--hero-soft);
		min-height: 2lh;
	}

	@media (max-width: 420px) {
		.controls {
			gap: 4px;
		}

		.tab {
			min-width: 0;
			padding: 0 12px;
			font-size: 13px;
		}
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
