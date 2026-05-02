<script lang="ts">
	import { goto } from '$app/navigation';
	import { getFirebaseDb } from '$lib/firebase/client';
	import { getFirebasePublicConfig } from '$lib/firebase/env';
	import { firebaseUser } from '$lib/stores/auth';
	import { subscribeMySongLists } from '$lib/services/songLists';
	import type { SongList } from '$lib/models/schema';
	import ArrowRight from 'lucide-svelte/icons/arrow-right';

	let lists = $state<Record<string, SongList>>({});

	$effect(() => {
		const cfg = getFirebasePublicConfig();
		if (!cfg.isConfigured) return;
		const u = $firebaseUser;
		if (!u) return;
		const db = getFirebaseDb();
		return subscribeMySongLists(db, u.uid, (l) => {
			lists = l;
		});
	});
</script>

<div class="mx-auto max-w-4xl">
	<header class="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
		<div>
			<p class="label-caps">Collections</p>
			<h1 class="font-display text-4xl text-primary">Song lists</h1>
			<p class="mt-2 text-on-surface-variant">Concerts, practice sets, and teaching paths.</p>
		</div>
		<button
			type="button"
			class="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-on-primary shadow-lg transition hover:bg-primary/90"
			onclick={() => goto('/lists/new')}
		>
			New list
		</button>
	</header>

	<div class="space-y-4">
		{#each Object.entries(lists) as [id, L] (id)}
			<a
				href="/lists/{id}"
				class="glass-panel flex items-center justify-between gap-4 rounded-2xl p-6 transition hover:border-primary/30"
			>
				<div>
					<h2 class="font-display text-2xl text-on-surface">{L.title}</h2>
					<p class="mt-1 text-sm capitalize text-on-surface-variant">{L.visibility}</p>
				</div>
				<ArrowRight class="h-5 w-5 text-outline" aria-hidden="true" />
			</a>
		{:else}
			<p class="py-16 text-center text-on-surface-variant">No lists yet.</p>
		{/each}
	</div>
</div>
