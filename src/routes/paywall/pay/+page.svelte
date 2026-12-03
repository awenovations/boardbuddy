<script lang="ts">
	import { loadStripe } from '@stripe/stripe-js';
	import { env } from '$env/dynamic/public';
	import { page } from '$app/state';
	import Container from '@awenovations/aura/container.svelte';
	import TextField from '@awenovations/aura/text-field.svelte';

	let { data } = $props();

	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	let stripe = $state<any>(null);
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	let elements = $state<any>(null);
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	let paymentElement = $state<any>(null);
	let paymentElementContainer: HTMLDivElement;
	let email = $state(data.userEmail ?? '');
	let loading = $state(false);
	let errorMessage = $state(data.paymentError ?? '');

	$effect(() => {
		let active = true;

		const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

		(async () => {
			const stripeInstance = await loadStripe(env.PUBLIC_STRIPE_PUBLISHABLE_KEY);
			if (!active || !stripeInstance) return;

			stripe = stripeInstance;

			const elementsInstance = stripeInstance.elements({
				clientSecret: data.clientSecret!,
				appearance: { theme: isDark ? 'night' : 'stripe' }
			});

			elements = elementsInstance;

			const pe = elementsInstance.create('payment');
			pe.mount(paymentElementContainer);
			pe.on('change', (event: any) => {
				if (!event.empty) {
					errorMessage = event.error?.message ?? '';
				}
			});
			paymentElement = pe;
		})();

		return () => {
			active = false;
			paymentElement?.unmount?.();
		};
	});

	const handleSubmit = async () => {
		if (!stripe || !elements) return;

		loading = true;
		errorMessage = '';

		const { error } = await stripe.confirmPayment({
			elements,
			confirmParams: {
				return_url: `${page.url.origin}/paywall/pay/success`,
				payment_method_data: {
					billing_details: { email }
				}
			}
		});

		if (error) {
			errorMessage = error.message ?? 'Payment failed. Please try again.';
		}

		loading = false;
	};
</script>

<svelte:head>
	<title>BoardBuddy Lifetime checkout</title>
	<meta
		name="description"
		content="BoardBuddy Lifetime is a $30.00 one-time payment. No subscription."
	/>
</svelte:head>

<Container kind="filled" variant="elevated" class="pay-container" clearPadding>
	<div class="content-wrapper">
		<h1 class="checkout-heading">BoardBuddy Lifetime · $30.00 one-time</h1>
		<form
			onsubmit={(e) => {
				e.preventDefault();
				handleSubmit();
			}}
		>
			<div class="form-group">
				<TextField
					name="email"
					type="email"
					placeholder="email@example.com"
					value={email}
					oninput={(e) => (email = e.currentTarget.value)}
				>
					{#snippet label()}<span>Email</span>{/snippet}
				</TextField>
				<p class="hint">We'll send your receipt here.</p>

				<div bind:this={paymentElementContainer} class="stripe-element"></div>
			</div>

			{#if errorMessage}
				<div class="error-banner" role="alert">
					<span class="error-icon">!</span>
					<span>{errorMessage}</span>
				</div>
			{/if}

			<button class="bb-cta" type="submit" disabled={loading}>
				{loading ? 'Processing…' : 'Pay $30 — unlock lifetime access'}
			</button>
		</form>

		<p class="terms">
			By paying you agree to the BoardBuddy
			<a class="bb-link" href="/terms">Terms</a>
			and
			<a class="bb-link" href="/privacy">Privacy Policy</a>
			and Stripe's
			<a
				class="bb-link"
				href="https://stripe.com/legal/consumer"
				target="_blank"
				rel="noopener noreferrer">Link Terms</a
			>. One-time charge. No subscription.
			<a class="bb-link" href="/terms#refunds">Refund policy</a>.
		</p>
		<p class="trust">Payments processed by Stripe. BoardBuddy never sees your card number.</p>

		<a class="bb-link" href="/paywall">&larr; Back</a>
	</div>
</Container>

<style lang="scss">
	:global(.pay-container) {
		margin: 0 auto;
		position: relative;
		z-index: 20;
	}

	.checkout-heading {
		margin: 0;
		font: var(--aura-h3);
		color: var(--aura-secondary-60);
		line-height: 1.35;
		text-align: center;
	}

	.bb-cta {
		width: 100%;
	}

	.hint,
	.trust {
		margin: 0;
		font-size: 0.8rem;
		line-height: 1.4;
		color: var(--aura-tertiary-60);
	}

	.content-wrapper {
		box-sizing: border-box;
		padding: 2rem 1.25rem;
		width: min(30rem, calc(100vw - 2rem));
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
	}

	form {
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
	}

	.form-group {
		display: flex;
		flex-direction: column;
		gap: 1.214rem;
	}

	.stripe-element {
		min-height: 18rem;
	}

	.error-banner {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.75rem 1rem;
		border-radius: 0.5rem;
		background: color-mix(in srgb, var(--aura-error-40) 15%, transparent);
		border: 1px solid color-mix(in srgb, var(--aura-error-40) 40%, transparent);
		color: var(--aura-error-40);
		font: var(--aura-default-regular);
		font-size: 0.875rem;

		.error-icon {
			flex-shrink: 0;
			width: 1.25rem;
			height: 1.25rem;
			border-radius: 50%;
			border: 1.5px solid var(--aura-error-40);
			display: flex;
			align-items: center;
			justify-content: center;
			font-size: 0.75rem;
			font-weight: bold;
			line-height: 1;
		}
	}

	.terms {
		font: var(--aura-default-regular);
		font-size: 0.75rem;
		text-align: center;
		line-height: 1.45;
		color: var(--aura-font-color);
	}
</style>
