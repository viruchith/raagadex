<script lang="ts">
	import { browser } from '$app/environment';
	import { goto } from '$app/navigation';
	import { getFirebasePublicConfig } from '$lib/firebase/env';
	import { authReady, firebaseUser } from '$lib/stores/auth';
	import {
		registerWithEmail,
		signInWithEmail,
		signInWithGoogle
	} from '$lib/auth/initFirebaseAuth';

	let email = $state('');
	let password = $state('');
	let displayName = $state('');
	let mode = $state<'google' | 'login' | 'register'>('google');
	let err = $state<string | null>(null);
	let busy = $state(false);

	const cfg = getFirebasePublicConfig();

	$effect(() => {
		if (!browser) return;
		if ($authReady && $firebaseUser) queueMicrotask(() => goto('/'));
	});

	async function onGoogle() {
		err = null;
		busy = true;
		try {
			await signInWithGoogle();
		} catch (e) {
			err = e instanceof Error ? e.message : 'Sign-in failed';
		} finally {
			busy = false;
		}
	}

	async function onEmail() {
		err = null;
		busy = true;
		try {
			if (mode === 'register') await registerWithEmail(email, password, displayName);
			else await signInWithEmail(email, password);
		} catch (e) {
			err = e instanceof Error ? e.message : 'Authentication failed';
		} finally {
			busy = false;
		}
	}
</script>

<div class="flex min-h-screen flex-col items-center justify-center px-4 py-16">
	<div class="glass-lens w-full max-w-md rounded-3xl p-10">
		<h1 class="font-display text-center text-3xl text-primary">RaagaDex</h1>
		<p class="mt-2 text-center text-sm text-on-surface-variant">Sign in to your archive</p>

		{#if !cfg.isConfigured}
			<p class="mt-8 rounded-xl border border-error/40 bg-error/10 p-4 text-sm text-error">
				Firebase environment variables are missing. Copy <code class="text-on-surface">.env.example</code> to
				<code class="text-on-surface">.env</code> in this project folder (next to <code class="text-on-surface">package.json</code>) and add your Firebase web app keys.
			</p>
		{:else}
			<div class="mt-8 flex flex-col gap-3">
				<button
					type="button"
					class="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3.5 text-sm font-semibold text-on-primary shadow-lg transition hover:bg-primary/90 disabled:opacity-50"
					disabled={busy}
					onclick={onGoogle}
				>
					Continue with Google
				</button>
				<p class="text-center text-[11px] leading-relaxed text-on-surface-variant">
					Google sign-in opens in this tab (redirect). Add your dev URL under Firebase Authentication → Settings → Authorized domains if needed.
				</p>
				<div class="my-2 text-center text-xs uppercase tracking-widest text-outline">or email</div>
				{#if mode === 'register'}
					<input
						class="glass-input"
						placeholder="Display name"
						bind:value={displayName}
						autocomplete="name"
					/>
				{/if}
				<input class="glass-input" type="email" placeholder="Email" bind:value={email} autocomplete="email" />
				<input
					class="glass-input"
					type="password"
					placeholder="Password"
					bind:value={password}
					autocomplete={mode === 'register' ? 'new-password' : 'current-password'}
				/>
				<button
					type="button"
					class="rounded-full border border-white/20 py-3 text-sm font-semibold text-on-surface transition hover:bg-white/5 disabled:opacity-50"
					disabled={busy}
					onclick={onEmail}
				>
					{mode === 'register' ? 'Create account' : 'Sign in with email'}
				</button>
				<button
					type="button"
					class="text-center text-xs text-secondary hover:underline"
					onclick={() => (mode = mode === 'register' ? 'login' : 'register')}
				>
					{mode === 'register' ? 'Have an account? Sign in' : 'Need an account? Register'}
				</button>
			</div>
		{/if}

		{#if err}
			<p class="mt-4 text-center text-sm text-error">{err}</p>
		{/if}
	</div>
</div>
