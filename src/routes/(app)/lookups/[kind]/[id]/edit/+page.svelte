<script lang="ts">
	import { goto } from '$app/navigation';
	import { getFirebaseDb } from '$lib/firebase/client';
	import { firebaseUser } from '$lib/stores/auth';
	import { getLookupDoc } from '$lib/services/lookups';
	import LookupForm from '$lib/components/LookupForm.svelte';
	import { LOOKUP_LABELS } from '$lib/firestore/lookupKinds';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let initial = $state<import('$lib/services/lookups').LookupDoc | null>(null);
	let loadErr = $state<string | null>(null);

	$effect(() => {
		let cancelled = false;
		(async () => {
			const db = getFirebaseDb();
			const row = await getLookupDoc(db, data.kind, data.id);
			if (cancelled) return;
			if (!row) {
				loadErr = 'Not found';
				return;
			}
			if ($firebaseUser && (row.data as { ownerId?: string }).ownerId !== $firebaseUser.uid) {
				loadErr = 'Forbidden';
				return;
			}
			initial = row.data;
		})();
		return () => {
			cancelled = true;
		};
	});
</script>

<div class="mx-auto max-w-xl pb-16">
	<button type="button" class="mb-6 text-sm text-primary hover:underline" onclick={() => goto(`/lookups/${data.kind}`)}>
		← Back
	</button>
	<h1 class="font-display mb-8 text-3xl text-primary">Edit {LOOKUP_LABELS[data.kind]}</h1>
	{#if loadErr}
		<p class="text-error">{loadErr}</p>
	{:else if initial && $firebaseUser}
		<LookupForm kind={data.kind} ownerId={$firebaseUser.uid} existingId={data.id} {initial} />
	{:else}
		<p class="text-on-surface-variant">Loading…</p>
	{/if}
</div>
