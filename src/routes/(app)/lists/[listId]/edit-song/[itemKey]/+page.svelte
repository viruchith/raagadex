<script lang="ts">
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import { collection, doc, onSnapshot } from 'firebase/firestore';
	import { getFirebaseDb } from '$lib/firebase/client';
	import { firebaseUser } from '$lib/stores/auth';
	import { subscribeMyCarnaticSongs } from '$lib/services/carnaticSongs';
	import { subscribeMyFilmSongs } from '$lib/services/filmSongs';
	import { updateListItemsOrder } from '$lib/services/songLists';
	import { canEditSongList } from '$lib/permissions/song';
	import SearchSongPicker from '$lib/components/SearchSongPicker.svelte';
	import { COL } from '$lib/firestore/collections';
	import type { SongList, SongListItemKind, CarnaticSong, FilmSong } from '$lib/models/schema';

	const listId = $derived($page.params.listId ?? '');
	const itemKey = $derived($page.params.itemKey ?? '');

	let list = $state<SongList | null>(null);
	let carnaticSongs = $state<Record<string, CarnaticSong>>({});
	let filmSongs = $state<Record<string, FilmSong>>({});
	let err = $state<string | null>(null);
	let busy = $state(false);

	let songKind = $state<SongListItemKind>('carnatic');
	let songId = $state('');
	let notes = $state('');
	let orderPosition = $state(1);
	let initializedForItem = $state<string | null>(null);

	$effect(() => {
		const id = listId;
		if (!id) return;
		const off = onSnapshot(
			doc(getFirebaseDb(), COL.songLists, id),
			(snap) => {
				err = null;
				list = snap.exists() ? (snap.data() as SongList) : null;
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
		const u1 = subscribeMyCarnaticSongs(db, u.uid, (rows) => {
			carnaticSongs = rows;
		});
		const u2 = subscribeMyFilmSongs(db, u.uid, (rows) => {
			filmSongs = rows;
		});
		return () => {
			u1();
			u2();
		};
	});

	const canEdit = $derived(canEditSongList($firebaseUser?.uid, list));

	const orderedItems = $derived.by(() => {
		if (!list?.items) return [];
		return Object.entries(list.items)
			.map(([k, v]) => ({ itemKey: k, ...v }))
			.sort((a, b) => {
				const d = a.order - b.order;
				return d !== 0 ? d : a.itemKey.localeCompare(b.itemKey);
			});
	});

	const currentItem = $derived.by(() => orderedItems.find((it) => it.itemKey === itemKey) ?? null);

	$effect(() => {
		const cur = currentItem;
		if (!cur) return;
		if (initializedForItem === cur.itemKey) return;
		songKind = cur.songKind;
		songId = cur.songId;
		notes = cur.notes ?? '';
		orderPosition = Math.max(1, orderedItems.findIndex((it) => it.itemKey === cur.itemKey) + 1);
		initializedForItem = cur.itemKey;
	});

	const excludeIds = $derived.by(() => {
		if (!list?.items) return [];
		const ids: string[] = [];
		for (const [k, it] of Object.entries(list.items)) {
			if (k === itemKey) continue;
			if (it.songKind === songKind) ids.push(it.songId);
		}
		return ids;
	});

	async function save() {
		err = null;
		const u = $firebaseUser;
		if (!u || !list || !canEdit) return;
		if (!songId) {
			err = 'Select a song';
			return;
		}
		busy = true;
		try {
			const base = orderedItems.filter((it) => it.itemKey !== itemKey);
			const insertAt = Math.max(0, Math.min(orderPosition - 1, base.length));
			base.splice(insertAt, 0, {
				itemKey,
				songKind,
				songId,
				order: insertAt,
				notes: notes.trim()
			});

			const nextItems: SongList['items'] = {};
			base.forEach((it, index) => {
				nextItems[it.itemKey] = {
					songKind: it.songKind,
					songId: it.songId,
					order: index,
					notes: it.notes
				};
			});

			await updateListItemsOrder(getFirebaseDb(), listId, u.uid, nextItems);
			await goto(`/lists/${listId}`);
		} catch (e) {
			err = e instanceof Error ? e.message : 'Failed to save';
		} finally {
			busy = false;
		}
	}
</script>

{#if !list}
	<p class="py-20 text-center text-on-surface-variant">Loading…</p>
{:else if !canEdit}
	<p class="text-error">You cannot edit this list item.</p>
{:else if !currentItem}
	<p class="text-error">List item not found.</p>
{:else}
	<div class="mx-auto max-w-2xl pb-20">
		<button type="button" class="mb-6 text-sm text-primary hover:underline" onclick={() => goto(`/lists/${listId}`)}>
			← Back to list
		</button>
		<h1 class="font-display mb-8 text-3xl text-primary">Edit list song</h1>
		{#if err}
			<p class="mb-4 rounded-xl border border-error/40 bg-error/10 p-4 text-sm text-error">{err}</p>
		{/if}
		<div class="glass-panel space-y-5 rounded-2xl p-6">
			<div>
				<p class="label-caps mb-1 pl-1">Category</p>
				<select
					class="glass-input"
					bind:value={songKind}
					onchange={() => {
						songId = '';
					}}
				>
					<option value="carnatic">Carnatic</option>
					<option value="film">Film</option>
				</select>
			</div>

			<SearchSongPicker
				label="Song"
				kind={songKind}
				carnaticSongs={carnaticSongs}
				filmSongs={filmSongs}
				excludeSongIds={excludeIds}
				bind:valueId={songId}
			/>

			<div>
				<p class="label-caps mb-1 pl-1">Order position</p>
				<input class="glass-input" type="number" min="1" max={orderedItems.length} bind:value={orderPosition} />
				<p class="mt-1 text-xs text-on-surface-variant">Use 1 to {orderedItems.length} (current list size).</p>
			</div>

			<div>
				<p class="label-caps mb-1 pl-1">Per-song notes</p>
				<textarea class="glass-input min-h-[90px] rounded-2xl" bind:value={notes}></textarea>
			</div>

			<button
				type="button"
				class="w-full rounded-full bg-primary py-3 text-sm font-semibold text-on-primary disabled:opacity-50"
				disabled={busy}
				onclick={save}
			>
				Save changes
			</button>
		</div>
	</div>
{/if}
