<script lang="ts">
	import { goto } from '$app/navigation';
	import { getFirebaseDb } from '$lib/firebase/client';
	import { getFirebasePublicConfig } from '$lib/firebase/env';
	import { firebaseUser } from '$lib/stores/auth';
	import { subscribeMyCarnaticSongs } from '$lib/services/carnaticSongs';
	import { subscribeMyFilmSongs } from '$lib/services/filmSongs';
	import { subscribeMySongLists } from '$lib/services/songLists';
	import { resolveListSongPreviews, type ListSongPreviewRow } from '$lib/services/listItemPreview';
	import type { CarnaticSong, FilmSong } from '$lib/models/schema';
	import type { SongList } from '$lib/models/schema';
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import Pin from 'lucide-svelte/icons/pin';

	let carnatic = $state<Record<string, CarnaticSong>>({});
	let film = $state<Record<string, FilmSong>>({});
	let lists = $state<Record<string, SongList>>({});
	let pinnedPreviews = $state<Record<string, ListSongPreviewRow[]>>({});

	$effect(() => {
		const cfg = getFirebasePublicConfig();
		if (!cfg.isConfigured) return;
		const u = $firebaseUser;
		if (!u) return;
		const db = getFirebaseDb();
		const u1 = subscribeMyCarnaticSongs(db, u.uid, (s) => {
			carnatic = s;
		});
		const u2 = subscribeMyFilmSongs(db, u.uid, (s) => {
			film = s;
		});
		const u3 = subscribeMySongLists(db, u.uid, (l) => {
			lists = l;
		});
		return () => {
			u1();
			u2();
			u3();
		};
	});

	const pinnedListsOrdered = $derived.by(() =>
		Object.entries(lists)
			.filter(([, L]) => L.pinned === true)
			.sort((a, b) => (b[1].updatedAt ?? 0) - (a[1].updatedAt ?? 0))
	);

	$effect(() => {
		const cfg = getFirebasePublicConfig();
		const u = $firebaseUser;
		const pinned = pinnedListsOrdered;
		const c = carnatic;
		const f = film;
		if (!cfg.isConfigured || !u) return;
		const db = getFirebaseDb();
		let cancelled = false;
		(async () => {
			const next: Record<string, ListSongPreviewRow[]> = {};
			for (const [id, L] of pinned) {
				next[id] = await resolveListSongPreviews(db, L, c, f, 8);
				if (cancelled) return;
			}
			if (!cancelled) pinnedPreviews = next;
		})();
		return () => {
			cancelled = true;
		};
	});

	const songCount = $derived(Object.keys(carnatic).length + Object.keys(film).length);
	const listCount = $derived(Object.keys(lists).length);

	type Recent = { kind: 'carnatic' | 'film'; id: string; song: CarnaticSong | FilmSong };

	const recent = $derived.by(() => {
		const rows: Recent[] = [
			...Object.entries(carnatic).map(([id, song]) => ({ kind: 'carnatic' as const, id, song })),
			...Object.entries(film).map(([id, song]) => ({ kind: 'film' as const, id, song }))
		];
		return rows.sort((a, b) => (b.song.updatedAt ?? 0) - (a.song.updatedAt ?? 0)).slice(0, 5);
	});

</script>

<div class="mx-auto max-w-5xl">
	<header class="mb-8 flex flex-wrap items-center justify-between gap-3">
		<h1 class="font-display text-4xl font-light text-primary sm:text-5xl">Dashboard</h1>
		<div class="flex flex-wrap gap-2">
			<button
				type="button"
				class="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary shadow-lg transition hover:bg-primary/90"
				onclick={() => goto('/carnatic-songs/new')}
			>
				Add carnatic song
			</button>
			<button
				type="button"
				class="rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold text-primary transition hover:bg-white/5"
				onclick={() => goto('/film-songs/new')}
			>
				Add film song
			</button>
		</div>
	</header>

	{#if pinnedListsOrdered.length > 0}
		<section class="mb-12">
			<div class="mb-4 flex items-center justify-between gap-4">
				<h2 class="font-display text-2xl text-primary">Pinned lists</h2>
				<a href="/lists" class="text-sm font-semibold text-secondary hover:underline">All lists</a>
			</div>
			<div class="grid gap-6 lg:grid-cols-2">
				{#each pinnedListsOrdered as [listId, L] (listId)}
					<div class="glass-panel flex flex-col rounded-2xl p-6">
						<div class="flex items-start justify-between gap-3">
							<a href="/lists/{listId}" class="group min-w-0">
								<p class="inline-flex items-center gap-2 font-display text-xl text-on-surface group-hover:text-primary">
									<Pin class="h-5 w-5 shrink-0 text-secondary" aria-hidden="true" />
									<span class="truncate">{L.title}</span>
								</p>
								<p class="mt-1 text-xs capitalize text-on-surface-variant">{L.visibility}</p>
							</a>
							<a
								href="/lists/{listId}"
								class="shrink-0 rounded-full border border-white/15 p-2 text-outline transition hover:border-primary/40 hover:text-primary"
								aria-label="Open list"
							>
								<ArrowRight class="h-5 w-5" />
							</a>
						</div>
						<ul class="mt-4 divide-y divide-white/10 border-t border-white/10 pt-4">
							{#if pinnedPreviews[listId] === undefined}
								<li class="py-6 text-center text-sm text-on-surface-variant">Loading preview…</li>
							{:else if pinnedPreviews[listId].length === 0}
								<li class="py-6 text-center text-sm text-on-surface-variant">No songs in this list yet.</li>
							{:else}
								{#each pinnedPreviews[listId] as row (row.songKind + row.songId)}
									<li>
										<a
											href={row.href}
											class="flex flex-col gap-0.5 py-3 transition first:pt-2 hover:bg-white/[0.04]"
										>
											<span class="font-medium text-on-surface">{row.songName}</span>
											<span class="text-sm text-on-surface-variant">
												{row.songKind === 'carnatic' ? 'Carnatic' : 'Film'}
												{#if row.detailLine}
													<span class="text-outline"> · </span>{row.detailLine}
												{/if}
											</span>
										</a>
									</li>
								{/each}
							{/if}
						</ul>
					</div>
				{/each}
			</div>
		</section>
	{/if}

	<div class="grid gap-6 md:grid-cols-2">
		<button
			type="button"
			class="glass-panel group flex flex-col rounded-2xl p-8 text-left transition hover:border-primary/40"
			onclick={() => goto('/library')}
		>
			<p class="label-caps">Library</p>
			<p class="font-display mt-2 text-4xl text-on-surface">{songCount}</p>
			<p class="mt-1 text-sm text-on-surface-variant">Songs indexed</p>
			<span class="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary group-hover:gap-3">
				Open library <ArrowRight class="h-4 w-4" aria-hidden="true" />
			</span>
		</button>
		<button
			type="button"
			class="glass-panel group flex flex-col rounded-2xl p-8 text-left transition hover:border-primary/40"
			onclick={() => goto('/lists')}
		>
			<p class="label-caps">Song lists</p>
			<p class="font-display mt-2 text-4xl text-on-surface">{listCount}</p>
			<p class="mt-1 text-sm text-on-surface-variant">Sets & playlists</p>
			<span class="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary group-hover:gap-3">
				Manage lists <ArrowRight class="h-4 w-4" aria-hidden="true" />
			</span>
		</button>
	</div>

	<section class="mt-12">
		<div class="mb-4 flex items-center justify-between">
			<h2 class="font-display text-2xl text-primary">Recently touched</h2>
			<a href="/library" class="text-sm font-semibold text-secondary hover:underline">View all</a>
		</div>
		<div class="glass-panel divide-y divide-white/10 rounded-2xl">
			{#if recent.length === 0}
				<p class="p-8 text-center text-on-surface-variant">No songs yet. Add your first piece.</p>
			{:else}
				{#each recent as row (row.kind + row.id)}
					<a
						href={row.kind === 'carnatic' ? `/carnatic-songs/${row.id}` : `/film-songs/${row.id}`}
						class="flex items-center justify-between gap-4 px-6 py-4 transition hover:bg-white/5"
					>
						<div>
							<p class="font-display text-lg text-on-surface">{row.song.songName}</p>
							<p class="text-sm text-on-surface-variant">
								{row.kind === 'carnatic' ? 'Carnatic' : 'Film'}
							</p>
						</div>
						<ArrowRight class="h-5 w-5 shrink-0 text-outline" aria-hidden="true" />
					</a>
				{/each}
			{/if}
		</div>
	</section>
</div>
