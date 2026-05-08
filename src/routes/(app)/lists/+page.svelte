<script lang="ts">
	import { goto } from '$app/navigation';
	import { getFirebaseDb } from '$lib/firebase/client';
	import { getFirebasePublicConfig } from '$lib/firebase/env';
	import { firebaseUser } from '$lib/stores/auth';
	import { subscribeMySongLists } from '$lib/services/songLists';
	import type { SongList } from '$lib/models/schema';
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import Pin from 'lucide-svelte/icons/pin';

	let lists = $state<Record<string, SongList>>({});

	const sortedLists = $derived.by(() =>
		Object.entries(lists).sort((a, b) => {
			const pa = a[1].pinned === true ? 1 : 0;
			const pb = b[1].pinned === true ? 1 : 0;
			if (pb !== pa) return pb - pa;
			return (b[1].updatedAt ?? 0) - (a[1].updatedAt ?? 0);
		})
	);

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
		{#each sortedLists as [id, L] (id)}
			<a
				href="/lists/{id}"
				class="glass-panel flex items-center justify-between gap-4 rounded-2xl p-6 transition hover:border-primary/30"
			>
				<div class="min-w-0">
					<h2 class="flex items-center gap-2 font-display text-2xl text-on-surface">
						{#if L.pinned === true}
							<Pin class="h-6 w-6 shrink-0 text-secondary" aria-hidden="true" />
						{/if}
						<span class="truncate">{L.title}</span>
					</h2>
					<p class="mt-1 text-sm capitalize text-on-surface-variant">{L.visibility}</p>
				</div>
				<ArrowRight class="h-5 w-5 text-outline" aria-hidden="true" />
			</a>
		{:else}
			<p class="py-16 text-center text-on-surface-variant">No lists yet.</p>
		{/each}
	</div>
</div>
