<script lang="ts">
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import SignUp from '$lib/components/signup/signup.svelte';
	import AuthWrapper from '$lib/components/auth-wrapper/auth-wrapper.svelte';
	import Seo from '$lib/components/seo/seo.svelte';
	import { showToast } from '@awenovations/aura/toast.store';

	let loading = $state(false);

	const onSubmit = () => {
		loading = true;

		return async ({ result }) => {
			loading = false;
			if (result.type === 'failure') {
				// A Turnstile token can only be used once.
				(window as any).turnstile?.reset();
				showToast({
					severity: 'error',
					message: result.data.message ?? 'Sorry, something went wrong, please try again!'
				});
			} else {
				goto(result.location);
				showToast({
					severity: 'success',
					message: 'Thanks for signing up! Check your email to confirm your account.'
				});
			}
		};
	};

	const signUpWithGoogleHandler = () => {
		goto('/signin/providers/google');
	};

	const signUpWithAppleHandler = () => {
		goto('/signin/providers/apple');
	};
</script>

<Seo
	title="Create your BoardBuddy account"
	description="Create a BoardBuddy account. The trial is 3 days and does not ask for a credit card."
	path="/signup"
	noindex
/>

<AuthWrapper>
	<form method="post" use:enhance={onSubmit} id="signup-form">
		<SignUp {loading} {signUpWithGoogleHandler} {signUpWithAppleHandler} />
	</form>
</AuthWrapper>

<style lang="scss">
	form {
		display: flex;
		flex-direction: column;
		justify-content: flex-start;
		align-items: center;
	}
</style>
