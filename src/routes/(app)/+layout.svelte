<script lang="ts">
	import AppChrome from '$lib/components/AppChrome.svelte';
	import { browser } from '$app/environment';
	import { goto } from '$app/navigation';
	import { authReady, firebaseUser } from '$lib/stores/auth';
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();

	$effect(() => {
		if (!browser) return;
		if ($authReady && !$firebaseUser) {
			queueMicrotask(() => goto('/login'));
		}
	});
</script>

{#if !$authReady}
	<div
		class="flex min-h-0 flex-1 items-center justify-center bg-background py-16 text-on-surface-variant"
		role="status"
		aria-live="polite"
	>
		Starting RaagaDex…
	</div>
{:else if !$firebaseUser}
	<div class="flex min-h-0 flex-1 items-center justify-center bg-background py-16 text-on-surface-variant" role="status">
		Opening sign-in…
	</div>
{:else}
	<AppChrome>{@render children()}</AppChrome>
{/if}
