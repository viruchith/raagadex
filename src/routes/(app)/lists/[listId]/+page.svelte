<script lang="ts">
	import { page } from '$app/stores';
	import { getFirebaseDb } from '$lib/firebase/client';
	import { firebaseUser } from '$lib/stores/auth';
	import { updateSongList, updateListItemsOrder, deleteSongList } from '$lib/services/songLists';
	import { subscribeMyCarnaticSongs } from '$lib/services/carnaticSongs';
	import { subscribeMyFilmSongs } from '$lib/services/filmSongs';
	import { resolveListSongItem, songDisplayName, type ResolvedSong } from '$lib/services/songResolve';
	import type { SongList, ListVisibility, CarnaticSong, FilmSong } from '$lib/models/schema';
	import { canEditSongList, canReadSongList } from '$lib/permissions/song';
	import { collection, doc, onSnapshot } from 'firebase/firestore';
	import { COL } from '$lib/firestore/collections';
	import { goto } from '$app/navigation';
	import Copy from 'lucide-svelte/icons/copy';
	import Pencil from 'lucide-svelte/icons/pencil';
	import SearchSongPicker from '$lib/components/SearchSongPicker.svelte';

	const listId = $derived($page.params.listId ?? '');

	let list = $state<SongList | null>(null);
	let myCarnatic = $state<Record<string, CarnaticSong>>({});
	let myFilm = $state<Record<string, FilmSong>>({});
	let resolvedByItemKey = $state<Record<string, ResolvedSong | undefined>>({});
	let err = $state<string | null>(null);
	let addSongId = $state('');
	let addKind = $state<'carnatic' | 'film'>('carnatic');
	let studentUid = $state('');
	let visibility = $state<ListVisibility>('private');
	let listPinned = $state(false);
	let activeSongsTab = $state<'all' | 'carnatic' | 'film'>('all');

	$effect(() => {
		const id = listId;
		if (!id) return;
		const db = getFirebaseDb();
		const off = onSnapshot(
			doc(db, COL.songLists, id),
			(snap) => {
				err = null;
				list = snap.exists() ? (snap.data() as SongList) : null;
				if (list) {
					visibility = list.visibility;
					listPinned = list.pinned === true;
					studentUid = list.sharedWith ? Object.keys(list.sharedWith).join(', ') : '';
				}
			},
			(e) => {
				err = e.message;
			}
		);
		return () => off();
	});

	$effect(() => {
		const u = $firebaseUser;
		if (!u) return;
		const db = getFirebaseDb();
		const u1 = subscribeMyCarnaticSongs(db, u.uid, (s) => {
			myCarnatic = s;
		});
		const u2 = subscribeMyFilmSongs(db, u.uid, (s) => {
			myFilm = s;
		});
		return () => {
			u1();
			u2();
		};
	});

	$effect(() => {
		const L = list;
		const db = getFirebaseDb();
		if (!L?.items) {
			resolvedByItemKey = {};
			return;
		}
		const unsubs: (() => void)[] = [];
		resolvedByItemKey = {};
		for (const [itemKey, it] of Object.entries(L.items)) {
			if (!it.songId) continue;
			if (it.songKind === 'carnatic') {
				unsubs.push(
					onSnapshot(
						doc(db, COL.carnaticSongs, it.songId),
						(snap) => {
							if (!snap.exists()) {
								resolvedByItemKey = { ...resolvedByItemKey, [itemKey]: undefined };
								return;
							}
							const song = snap.data() as CarnaticSong;
							resolvedByItemKey = {
								...resolvedByItemKey,
								[itemKey]: { kind: 'carnatic', id: it.songId, song }
							};
						},
						() => {
							resolvedByItemKey = { ...resolvedByItemKey, [itemKey]: undefined };
						}
					)
				);
			} else if (it.songKind === 'film') {
				unsubs.push(
					onSnapshot(
						doc(db, COL.filmSongs, it.songId),
						(snap) => {
							if (!snap.exists()) {
								resolvedByItemKey = { ...resolvedByItemKey, [itemKey]: undefined };
								return;
							}
							const song = snap.data() as FilmSong;
							resolvedByItemKey = {
								...resolvedByItemKey,
								[itemKey]: { kind: 'film', id: it.songId, song }
							};
						},
						() => {
							resolvedByItemKey = { ...resolvedByItemKey, [itemKey]: undefined };
						}
					)
				);
			} else {
				let cancelled = false;
				resolveListSongItem(db, it).then((r) => {
					if (cancelled) return;
					resolvedByItemKey = { ...resolvedByItemKey, [itemKey]: r ?? undefined };
				});
				unsubs.push(() => {
					cancelled = true;
				});
			}
		}
		return () => unsubs.forEach((u) => u());
	});

	const orderedItems = $derived.by(() => {
		if (!list?.items) return [];
		return Object.entries(list.items)
			.map(([itemKey, it]) => ({ itemKey, ...it }))
			.sort((a, b) => {
				const d = a.order - b.order;
				return d !== 0 ? d : a.itemKey.localeCompare(b.itemKey);
			});
	});

	const groupedOrderedItems = $derived.by(() => {
		const all = orderedItems;
		const carnatic = all.filter((it) => (it.songKind ?? resolveRow(it.itemKey)?.kind) === 'carnatic');
		const film = all.filter((it) => (it.songKind ?? resolveRow(it.itemKey)?.kind) === 'film');
		return { all, carnatic, film };
	});

	const visibleOrderedItems = $derived.by(() => {
		if (activeSongsTab === 'carnatic') return groupedOrderedItems.carnatic;
		if (activeSongsTab === 'film') return groupedOrderedItems.film;
		return groupedOrderedItems.all;
	});

	const canEdit = $derived(canEditSongList($firebaseUser?.uid, list));
	const canRead = $derived(canReadSongList($firebaseUser?.uid, list));

	const songIdsAlreadyInListForKind = $derived.by(() => {
		if (!list?.items) return [] as string[];
		const ids: string[] = [];
		for (const it of Object.values(list.items)) {
			if (it.songKind === addKind) ids.push(it.songId);
		}
		return ids;
	});

	function resolveRow(itemKey: string) {
		return resolvedByItemKey[itemKey];
	}

	async function saveSharing() {
		if (!listId || !list || !$firebaseUser || !canEdit) return;
		const sw: Record<string, boolean> = {};
		if (visibility === 'shared') {
			for (const part of studentUid.split(/[\s,]+/).filter(Boolean)) {
				sw[part] = true;
			}
		}
		await updateSongList(
			getFirebaseDb(),
			listId,
			$firebaseUser.uid,
			{
				title: list.title,
				description: list.description,
				pinned: listPinned,
				visibility,
				sharedWith: sw,
				items: list.items
			},
			list
		);
	}

	async function addSongToList() {
		if (!listId || !list || !$firebaseUser || !canEdit || !addSongId) return;
		const max = orderedItems.reduce((m, it) => Math.max(m, it.order), -1);
		const db = getFirebaseDb();
		const key = doc(collection(db, COL.songLists)).id;
		const nextItems = {
			...list.items,
			[key]: { songKind: addKind, songId: addSongId, order: max + 1, notes: '' }
		};
		await updateListItemsOrder(db, listId, $firebaseUser.uid, nextItems);
		addSongId = '';
	}

	async function removeItem(itemKey: string) {
		if (!listId || !list || !$firebaseUser || !canEdit) return;
		const next = { ...list.items };
		delete next[itemKey];
		await updateListItemsOrder(getFirebaseDb(), listId, $firebaseUser.uid, next);
	}

	async function destroyList() {
		if (!listId || !list || !$firebaseUser || !canEdit) return;
		if (!confirm('Delete this list permanently?')) return;
		await deleteSongList(getFirebaseDb(), listId, $firebaseUser.uid);
		goto('/lists');
	}

	function copyShareLink() {
		const url = `${typeof window !== 'undefined' ? window.location.origin : ''}/share/${listId}`;
		navigator.clipboard?.writeText(url);
	}
</script>

{#if err}
	<p class="text-error">{err}</p>
{:else if !list}
	<p class="py-24 text-center text-on-surface-variant">Loading…</p>
{:else if !canRead}
	<p class="text-error">You do not have access to this list.</p>
{:else}
	<div class="mx-auto max-w-4xl overflow-x-hidden pb-24">
		<header class="mb-8">
			<p class="label-caps">Song list</p>
			<h1 class="font-display text-4xl text-primary">{list.title}</h1>
			{#if list.description}
				<p class="mt-3 text-on-surface-variant">{list.description}</p>
			{/if}
		</header>

		{#if canEdit}

		<section class="glass-panel relative mb-8 z-10 rounded-2xl p-6">
			<div class="mb-3 flex flex-wrap items-center justify-between gap-3">
				<h2 class="font-display text-xl text-primary">Songs</h2>
				<div class="grid w-full max-w-[360px] grid-cols-3 rounded-full border border-white/15 bg-black/20 p-1">
					<button
						type="button"
						class="rounded-full px-2 py-1.5 text-xs font-semibold sm:px-4 sm:text-sm {activeSongsTab === 'all'
							? 'bg-primary text-on-primary'
							: 'text-on-surface-variant hover:bg-white/10'}"
						onclick={() => (activeSongsTab = 'all')}
					>
						All
					</button>
					<button
						type="button"
						class="rounded-full px-2 py-1.5 text-xs font-semibold sm:px-4 sm:text-sm {activeSongsTab === 'carnatic'
							? 'bg-primary text-on-primary'
							: 'text-on-surface-variant hover:bg-white/10'}"
						onclick={() => (activeSongsTab = 'carnatic')}
					>
						Carnatic
					</button>
					<button
						type="button"
						class="rounded-full px-2 py-1.5 text-xs font-semibold sm:px-4 sm:text-sm {activeSongsTab === 'film'
							? 'bg-primary text-on-primary'
							: 'text-on-surface-variant hover:bg-white/10'}"
						onclick={() => (activeSongsTab = 'film')}
					>
						Film
					</button>
				</div>
			</div>
			<div class="mt-6 overflow-x-auto">
				<table class="w-full table-fixed border-collapse text-left text-sm">
					<thead>
						<tr class="border-b border-white/10 bg-black/20">
							<th scope="col" class="w-12 px-2 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-primary/85">#</th>
							<th scope="col" class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-primary/85">
								Song title
							</th>
							<th
								scope="col"
								class="w-24 px-2 py-3 text-right text-xs font-semibold uppercase tracking-[0.08em] text-primary/85"
							>
								Actions
							</th>
						</tr>
					</thead>
					<tbody>
						{#each visibleOrderedItems as it (it.itemKey)}
							{@const globalIdx = orderedItems.findIndex((entry) => entry.itemKey === it.itemKey)}
							<tr class="border-b border-white/5 transition-colors hover:bg-white/[0.04]">
								<td class="px-2 py-3 text-on-surface-variant tabular-nums">{globalIdx + 1}</td>
								<td class="px-3 py-3">
									<p class="font-display text-base text-on-surface break-words">
										{#if resolveRow(it.itemKey)}
											{songDisplayName(resolveRow(it.itemKey)!)}
										{:else}
											…
										{/if}
									</p>
									{#if it.notes}
										<p class="mt-2 whitespace-pre-wrap text-sm text-on-surface-variant line-clamp-2">{it.notes}</p>
									{/if}
								</td>
								<td class="px-2 py-3">
									<div class="flex justify-end gap-1">
										{#if canEdit}
											<a
												href="/lists/{listId}/edit-song/{it.itemKey}"
												class="rounded-lg p-1.5 text-primary hover:bg-white/10 sm:p-2"
												aria-label="Edit list item"
											>
												<Pencil class="h-4 w-4 sm:h-5 sm:w-5" />
											</a>
										{/if}
									</div>
								</td>
							</tr>
						{:else}
							<tr>
								<td colspan="3" class="px-3 py-6 text-on-surface-variant">No songs in this tab yet.</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>

			<section class="glass-panel mb-8 rounded-2xl p-6">
				<h2 class="font-display text-xl text-primary">List settings</h2>
				<div class="mt-4 flex flex-col gap-4">
					<label class="flex cursor-pointer items-center gap-3 rounded-2xl border border-white/10 bg-black/15 px-4 py-3">
						<input type="checkbox" bind:checked={listPinned} class="rounded border-white/30" />
						<span class="text-sm text-on-surface">Pin on dashboard</span>
					</label>
					<select class="glass-input" bind:value={visibility}>
						<option value="private">Private</option>
						<option value="shared">Shared (student UIDs)</option>
						<option value="public">Public read-only</option>
					</select>
					{#if visibility === 'shared'}
						<textarea
							class="glass-input min-h-[80px] rounded-2xl"
							bind:value={studentUid}
							placeholder="Comma or space separated Firebase UIDs"
						></textarea>
					{/if}
					<div class="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
						<button
							type="button"
							class="w-full rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary sm:w-auto"
							onclick={saveSharing}
						>
							Save settings
						</button>
						<button
							type="button"
							class="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-sm text-on-surface sm:w-auto"
							onclick={copyShareLink}
						>
							<Copy class="h-4 w-4" aria-hidden="true" /> Copy public link
						</button>
					</div>
					<p class="text-xs text-on-surface-variant">
						Public link opens read-only for anyone. Shared lists require the student to sign in with that UID.
					</p>
				</div>
			</section>

			<section class="glass-panel relative z-20 mb-8 overflow-visible rounded-2xl p-6">
				<h2 class="font-display text-xl text-primary">Add song</h2>
				<div class="mt-4 flex flex-col gap-3">
					<label class="block max-w-xs">
						<span class="label-caps mb-1 block pl-1">Library</span>
						<select
							class="glass-input w-full"
							bind:value={addKind}
							onchange={() => {
								addSongId = '';
							}}
						>
							<option value="carnatic">Carnatic</option>
							<option value="film">Film</option>
						</select>
					</label>
					<div class="flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-end">
						<SearchSongPicker
							bind:valueId={addSongId}
							kind={addKind}
							carnaticSongs={myCarnatic}
							filmSongs={myFilm}
							label="Song"
							excludeSongIds={songIdsAlreadyInListForKind}
						/>
						<button
							type="button"
							class="w-full rounded-full bg-secondary-container px-5 py-3 text-sm font-semibold text-on-secondary-container sm:w-auto"
							onclick={addSongToList}
						>
							Add
						</button>
					</div>
				</div>
			</section>
		{/if}

	

		{#if canEdit}
			<div class="mt-10 flex justify-end">
				<button
					type="button"
					class="rounded-full border border-error/50 px-6 py-3 text-sm font-semibold text-error hover:bg-error/10"
					onclick={destroyList}
				>
					Delete list
				</button>
			</div>
		{/if}
	</div>
{/if}
