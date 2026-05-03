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
	import ChevronUp from 'lucide-svelte/icons/chevron-up';
	import ChevronDown from 'lucide-svelte/icons/chevron-down';
	import GripVertical from 'lucide-svelte/icons/grip-vertical';
	import Trash2 from 'lucide-svelte/icons/trash-2';
	import Copy from 'lucide-svelte/icons/copy';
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
	let reorderDragFrom = $state<number | null>(null);
	let reorderDragOver = $state<number | null>(null);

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

	function songHref(it: { songKind?: string; songId: string; itemKey: string }) {
		const k = it.songKind ?? resolveRow(it.itemKey)?.kind ?? 'carnatic';
		return k === 'film' ? `/film-songs/${it.songId}` : `/carnatic-songs/${it.songId}`;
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

	function persistItemOrder(arr: typeof orderedItems) {
		const nextItems: SongList['items'] = {};
		arr.forEach((it, i) => {
			nextItems[it.itemKey] = {
				songKind: it.songKind,
				songId: it.songId,
				order: i,
				notes: it.notes
			};
		});
		return nextItems;
	}

	async function moveItem(idx: number, dir: -1 | 1) {
		if (!listId || !list || !$firebaseUser || !canEdit) return;
		const arr = [...orderedItems];
		const j = idx + dir;
		if (j < 0 || j >= arr.length) return;
		[arr[idx], arr[j]] = [arr[j], arr[idx]];
		await updateListItemsOrder(getFirebaseDb(), listId, $firebaseUser.uid, persistItemOrder(arr));
	}

	function onReorderDragStart(idx: number, e: DragEvent) {
		reorderDragFrom = idx;
		reorderDragOver = null;
		e.dataTransfer!.effectAllowed = 'move';
		e.dataTransfer!.setData('text/plain', String(idx));
	}

	function onReorderDragEnd() {
		reorderDragFrom = null;
		reorderDragOver = null;
	}

	function onReorderDragOver(idx: number, e: DragEvent) {
		e.preventDefault();
		e.dataTransfer!.dropEffect = 'move';
		if (reorderDragFrom !== null && reorderDragFrom !== idx) reorderDragOver = idx;
	}

	function onReorderDragLeave(idx: number, e: DragEvent) {
		const li = e.currentTarget as HTMLElement;
		const rel = e.relatedTarget as Node | null;
		if (rel && li.contains(rel)) return;
		if (reorderDragOver === idx) reorderDragOver = null;
	}

	async function reorderFromDrag(fromIdx: number, toIdx: number) {
		if (!listId || !list || !$firebaseUser || !canEdit || fromIdx === toIdx) return;
		const arr = [...orderedItems];
		const [item] = arr.splice(fromIdx, 1);
		arr.splice(toIdx, 0, item);
		await updateListItemsOrder(getFirebaseDb(), listId, $firebaseUser.uid, persistItemOrder(arr));
	}

	async function onReorderDrop(toIdx: number, e: DragEvent) {
		e.preventDefault();
		const from = reorderDragFrom;
		onReorderDragEnd();
		if (from === null) return;
		await reorderFromDrag(from, toIdx);
	}

	async function saveItemNotes(itemKey: string, notes: string) {
		if (!listId || !list || !$firebaseUser || !canEdit) return;
		const cur = list.items[itemKey];
		if (!cur) return;
		const nextItems = {
			...list.items,
			[itemKey]: { ...cur, notes }
		};
		await updateListItemsOrder(getFirebaseDb(), listId, $firebaseUser.uid, nextItems);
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
	<div class="mx-auto max-w-4xl pb-24">
		<header class="mb-8">
			<p class="label-caps">Song list</p>
			<h1 class="font-display text-4xl text-primary">{list.title}</h1>
			{#if list.description}
				<p class="mt-3 text-on-surface-variant">{list.description}</p>
			{/if}
		</header>

		{#if canEdit}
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
					<div class="flex flex-wrap gap-3">
						<button
							type="button"
							class="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary"
							onclick={saveSharing}
						>
							Save settings
						</button>
						<button
							type="button"
							class="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-sm text-on-surface"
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
					<div class="flex flex-wrap items-end gap-3">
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
							class="shrink-0 rounded-full bg-secondary-container px-5 py-3 text-sm font-semibold text-on-secondary-container"
							onclick={addSongToList}
						>
							Add
						</button>
					</div>
				</div>
			</section>
		{/if}

		<section class="glass-panel relative z-10 rounded-2xl p-6">
			<h2 class="font-display text-xl text-primary">Order songs</h2>
			{#if canEdit && orderedItems.length > 0}
				<p class="mt-2 text-sm text-on-surface-variant">
					Drag the grip to reorder, or use the arrows. Order is saved automatically.
				</p>
			{/if}
			<ul class="mt-6 space-y-4">
				{#each orderedItems as it, idx (it.itemKey)}
					<li
						class="rounded-xl border border-white/10 bg-black/20 p-4 transition-[opacity,box-shadow] {reorderDragOver === idx
							? 'ring-2 ring-primary/45 ring-offset-2 ring-offset-[rgba(17,18,33,0.85)]'
							: ''} {reorderDragFrom === idx ? 'opacity-55' : ''}"
						ondragover={(e) => canEdit && onReorderDragOver(idx, e)}
						ondragleave={(e) => canEdit && onReorderDragLeave(idx, e)}
						ondrop={(e) => canEdit && onReorderDrop(idx, e)}
					>
						<div class="flex flex-wrap items-start justify-between gap-3">
							{#if canEdit}
								<div
									class="-ml-1 shrink-0 cursor-grab touch-none rounded-lg p-2 text-on-surface-variant hover:bg-white/10 active:cursor-grabbing"
									role="button"
									tabindex="0"
									aria-label="Drag to reorder"
									draggable="true"
									ondragstart={(e) => onReorderDragStart(idx, e)}
									ondragend={onReorderDragEnd}
								>
									<GripVertical class="h-5 w-5" aria-hidden="true" />
								</div>
							{/if}
							<div class="min-w-0 flex-1">
								<p class="font-display text-lg text-on-surface">
									{#if resolveRow(it.itemKey)}
										{songDisplayName(resolveRow(it.itemKey)!)}
									{:else}
										…
									{/if}
								</p>
								<p class="text-xs text-on-surface-variant">
									{it.songKind ?? resolveRow(it.itemKey)?.kind ?? '—'} · {it.songId.slice(0, 8)}…
								</p>
							</div>
							{#if canEdit}
								<div class="flex gap-1">
									<button
										type="button"
										class="rounded-lg p-2 hover:bg-white/10"
										aria-label="Move up"
										onclick={() => moveItem(idx, -1)}
									>
										<ChevronUp class="h-5 w-5" />
									</button>
									<button
										type="button"
										class="rounded-lg p-2 hover:bg-white/10"
										aria-label="Move down"
										onclick={() => moveItem(idx, 1)}
									>
										<ChevronDown class="h-5 w-5" />
									</button>
									<button
										type="button"
										class="rounded-lg p-2 text-error hover:bg-error/10"
										aria-label="Remove"
										onclick={() => removeItem(it.itemKey)}
									>
										<Trash2 class="h-5 w-5" />
									</button>
								</div>
							{/if}
						</div>
						{#if canEdit}
							<label class="mt-3 block text-xs uppercase text-outline">
								Per-song notes
								<textarea
									class="glass-input mt-1 min-h-[72px] rounded-xl text-sm"
									value={it.notes ?? ''}
									onblur={(e) => saveItemNotes(it.itemKey, (e.target as HTMLTextAreaElement).value)}
								></textarea>
							</label>
						{:else if it.notes}
							<p class="mt-3 whitespace-pre-wrap text-sm text-on-surface-variant">{it.notes}</p>
						{/if}
						{#if resolveRow(it.itemKey)}
							<a href={songHref(it)} class="mt-2 inline-block text-sm font-semibold text-secondary hover:underline"
								>Open song</a
							>
						{/if}
					</li>
				{:else}
					<li class="text-on-surface-variant">No songs in this list yet.</li>
				{/each}
			</ul>
		</section>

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
