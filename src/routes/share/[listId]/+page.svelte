<script lang="ts">
	import { page } from '$app/stores';
	import { getFirebaseDb } from '$lib/firebase/client';
	import { getFirebasePublicConfig } from '$lib/firebase/env';
	import { doc, onSnapshot } from 'firebase/firestore';
	import { getSong } from '$lib/services/songs';
	import type { SongList, Song } from '$lib/models/schema';

	const listId = $derived($page.params.listId);

	let list = $state<SongList | null>(null);
	let songs = $state<Record<string, Song | undefined>>({});
	let err = $state<string | null>(null);

	$effect(() => {
		const cfg = getFirebasePublicConfig();
		if (!cfg.isConfigured) {
			err = 'App not configured';
			return;
		}
		const id = listId;
		if (!id) return;
		const db = getFirebaseDb();
		const off = onSnapshot(
			doc(db, 'songLists', id),
			async (snap) => {
				err = null;
				if (!snap.exists()) {
					list = null;
					return;
				}
				const L = snap.data() as SongList;
				list = L;
				if (L.visibility !== 'public') {
					err = 'This list is not public.';
					return;
				}
				const ids = [...new Set(Object.values(L.items ?? {}).map((i) => i.songId))];
				const next: Record<string, Song | undefined> = {};
				for (const sid of ids) {
					next[sid] = (await getSong(db, sid)) ?? undefined;
				}
				songs = next;
			},
			(e) => {
				err = e.message;
			}
		);
		return () => off();
	});

	const ordered = $derived.by(() => {
		if (!list?.items) return [];
		return Object.entries(list.items)
			.map(([k, v]) => ({ k, ...v }))
			.sort((a, b) => a.order - b.order);
	});
</script>

<div class="min-h-screen px-4 py-12">
	<div class="mx-auto max-w-2xl">
		<p class="text-center text-sm text-on-surface-variant">RaagaDex · public set</p>
		{#if err}
			<p class="mt-8 text-center text-error">{err}</p>
		{:else if !list}
			<p class="mt-8 text-center text-on-surface-variant">Loading…</p>
		{:else}
			<h1 class="font-display mt-4 text-center text-4xl text-primary">{list.title}</h1>
			<ul class="mt-10 space-y-4">
				{#each ordered as it (it.k)}
					<li class="glass-panel rounded-2xl px-5 py-4">
						<p class="font-display text-xl text-on-surface">{songs[it.songId]?.title ?? 'Piece'}</p>
						<p class="text-sm text-on-surface-variant">
							{songs[it.songId]?.genre === 'film' ? 'Film' : 'Carnatic'}
							{songs[it.songId]?.ragam ? ` · ${songs[it.songId]?.ragam}` : ''}
						</p>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</div>
