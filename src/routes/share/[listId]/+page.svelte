<script lang="ts">
	import { page } from '$app/stores';
	import { getFirebaseDb } from '$lib/firebase/client';
	import { getFirebasePublicConfig } from '$lib/firebase/env';
	import { doc, onSnapshot } from 'firebase/firestore';
	import { COL } from '$lib/firestore/collections';
	import { resolveListSongItem, songDisplayName, type ResolvedSong } from '$lib/services/songResolve';
	import type { SongList } from '$lib/models/schema';

	const listId = $derived($page.params.listId);

	let list = $state<SongList | null>(null);
	let resolved = $state<Record<string, ResolvedSong | undefined>>({});
	let err = $state<string | null>(null);
let tab = $state<'all' | 'carnatic' | 'film'>('all');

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
			doc(db, COL.songLists, id),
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
				const next: Record<string, ResolvedSong | undefined> = {};
				const ordered = Object.entries(L.items ?? {})
					.sort(([, a], [, b]) => (a.order ?? 0) - (b.order ?? 0));
				for (const [key, it] of ordered) {
					next[key] = (await resolveListSongItem(db, it)) ?? undefined;
				}
				resolved = next;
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

const filtered = $derived.by(() => {
	if (tab === 'all') return ordered;
	return ordered.filter((it) => (resolved[it.k]?.kind ?? it.songKind) === tab);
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
			<div class="mt-8 inline-flex rounded-full border border-white/15 bg-black/20 p-1">
				<button
					type="button"
					class="rounded-full px-4 py-2 text-sm font-semibold {tab === 'all'
						? 'bg-primary text-on-primary'
						: 'text-on-surface-variant hover:bg-white/10'}"
					onclick={() => (tab = 'all')}
				>
					All
				</button>
				<button
					type="button"
					class="rounded-full px-4 py-2 text-sm font-semibold {tab === 'carnatic'
						? 'bg-primary text-on-primary'
						: 'text-on-surface-variant hover:bg-white/10'}"
					onclick={() => (tab = 'carnatic')}
				>
					Carnatic
				</button>
				<button
					type="button"
					class="rounded-full px-4 py-2 text-sm font-semibold {tab === 'film'
						? 'bg-primary text-on-primary'
						: 'text-on-surface-variant hover:bg-white/10'}"
					onclick={() => (tab = 'film')}
				>
					Film
				</button>
			</div>
			<div class="glass-panel mt-6 overflow-x-auto rounded-2xl">
				<table class="w-full min-w-[520px] border-collapse text-left text-sm">
					<thead>
						<tr class="border-b border-white/10 bg-black/20">
							<th scope="col" class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-primary/85">#</th>
							<th scope="col" class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-primary/85">
								Song title
							</th>
						</tr>
					</thead>
					<tbody>
						{#each filtered as it, idx (it.k)}
							<tr class="border-b border-white/5">
								<td class="px-4 py-3 text-on-surface-variant tabular-nums">{idx + 1}</td>
								<td class="px-4 py-3 font-display text-on-surface">
									{resolved[it.k] ? songDisplayName(resolved[it.k]!) : 'Piece'}
								</td>
							</tr>
						{:else}
							<tr>
								<td colspan="2" class="px-4 py-6 text-on-surface-variant">No songs in this tab.</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</div>
</div>
