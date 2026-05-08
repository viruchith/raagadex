<script lang="ts">
	import { goto } from '$app/navigation';
	import { firebaseUser } from '$lib/stores/auth';
	import LookupForm from '$lib/components/LookupForm.svelte';
	import { LOOKUP_LABELS } from '$lib/firestore/lookupKinds';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<div class="mx-auto max-w-xl pb-16">
	<button type="button" class="mb-6 text-sm text-primary hover:underline" onclick={() => goto(`/lookups/${data.kind}`)}>
		← Back
	</button>
	<h1 class="font-display mb-8 text-3xl text-primary">New {LOOKUP_LABELS[data.kind]}</h1>
	{#if $firebaseUser}
		<LookupForm kind={data.kind} ownerId={$firebaseUser.uid} />
	{/if}
</div>
