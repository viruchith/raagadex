<script lang="ts">
	import { page } from '$app/stores';
	import { getFirebaseDb } from '$lib/firebase/client';
	import { firebaseUser } from '$lib/stores/auth';
	import { updateSongList, updateListItemsOrder, deleteSongList } from '$lib/services/songLists';
	import { subscribeMySongs } from '$lib/services/songs';
	import type { SongList, Song, ListVisibility } from '$lib/models/schema';
	import { canEditSongList, canReadSongList } from '$lib/permissions/song';
	import { collection, doc, onSnapshot } from 'firebase/firestore';
	import { goto } from '$app/navigation';
	import ChevronUp from 'lucide-svelte/icons/chevron-up';
	import ChevronDown from 'lucide-svelte/icons/chevron-down';
	import Trash2 from 'lucide-svelte/icons/trash-2';
	import Copy from 'lucide-svelte/icons/copy';

	const listId = $derived($page.params.listId ?? '');

	let list = $state<SongList | null>(null);
	let mySongs = $state<Record<string, Song>>({});
	let listSongs = $state<Record<string, Song | undefined>>({});
	let err = $state<string | null>(null);
	let addSongId = $state('');
	let studentUid = $state('');
	let visibility = $state<ListVisibility>('private');

	$effect(() => {
		const id = listId;
		if (!id) return;
		const db = getFirebaseDb();
		const off = onSnapshot(
			doc(db, 'songLists', id),
			(snap) => {
				err = null;
				list = snap.exists() ? (snap.data() as SongList) : null;
				if (list) {
					visibility = list.visibility;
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
		return subscribeMySongs(db, u.uid, (s) => {
			mySongs = s;
		});
	});

	$effect(() => {
		const db = getFirebaseDb();
		const L = list;
		listSongs = {};
		if (!L?.items) return;
		const uniq = [...new Set(Object.values(L.items).map((i) => i.songId))];
		const offs = uniq.map((sid) =>
			onSnapshot(doc(db, 'songs', sid), (snap) => {
				const next = snap.exists() ? (snap.data() as Song) : undefined;
				listSongs = { ...listSongs, [sid]: next };
			})
		);
		return () => offs.forEach((o) => o());
	});

	const orderedItems = $derived.by(() => {
		if (!list?.items) return [];
		return Object.entries(list.items)
			.map(([id, it]) => ({ id, ...it }))
			.sort((a, b) => a.order - b.order);
	});

	const canEdit = $derived(canEditSongList($firebaseUser?.uid, list));
	const canRead = $derived(canReadSongList($firebaseUser?.uid, list));

	function resolveSong(sid: string) {
		return listSongs[sid] ?? mySongs[sid];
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
		const key = doc(collection(db, 'songLists')).id;
		const nextItems = {
			...list.items,
			[key]: { songId: addSongId, order: max + 1, notes: '' }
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

	async function moveItem(idx: number, dir: -1 | 1) {
		if (!listId || !list || !$firebaseUser || !canEdit) return;
		const arr = [...orderedItems];
		const j = idx + dir;
		if (j < 0 || j >= arr.length) return;
		[arr[idx], arr[j]] = [arr[j], arr[idx]];
		const nextItems: SongList['items'] = {};
		arr.forEach((it, i) => {
			nextItems[it.id] = { songId: it.songId, order: i, notes: it.notes };
		});
		await updateListItemsOrder(getFirebaseDb(), listId, $firebaseUser.uid, nextItems);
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
				<h2 class="font-display text-xl text-primary">Sharing</h2>
				<div class="mt-4 flex flex-col gap-4">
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
							Save visibility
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

			<section class="glass-panel mb-8 rounded-2xl p-6">
				<h2 class="font-display text-xl text-primary">Add song</h2>
				<div class="mt-4 flex flex-wrap gap-3">
					<select class="glass-input max-w-md flex-1" bind:value={addSongId}>
						<option value="">Choose from your library…</option>
						{#each Object.entries(mySongs) as [sid, s] (sid)}
							<option value={sid}>{s.title}</option>
						{/each}
					</select>
					<button
						type="button"
						class="rounded-full bg-secondary-container px-5 py-3 text-sm font-semibold text-on-secondary-container"
						onclick={addSongToList}
					>
						Add
					</button>
				</div>
			</section>
		{/if}

		<section class="glass-panel rounded-2xl p-6">
			<h2 class="font-display text-xl text-primary">Order</h2>
			<ul class="mt-6 space-y-4">
				{#each orderedItems as it, idx (it.id)}
					<li class="rounded-xl border border-white/10 bg-black/20 p-4">
						<div class="flex flex-wrap items-start justify-between gap-3">
							<div class="min-w-0 flex-1">
								<p class="font-display text-lg text-on-surface">
									{resolveSong(it.songId)?.title ?? '…'}
								</p>
								<p class="text-xs text-on-surface-variant">{resolveSong(it.songId)?.ragam ?? ''}</p>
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
										onclick={() => removeItem(it.id)}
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
									onblur={(e) => saveItemNotes(it.id, (e.target as HTMLTextAreaElement).value)}
								></textarea>
							</label>
						{:else if it.notes}
							<p class="mt-3 whitespace-pre-wrap text-sm text-on-surface-variant">{it.notes}</p>
						{/if}
						{#if resolveSong(it.songId)}
							<a href="/songs/{it.songId}" class="mt-2 inline-block text-sm font-semibold text-secondary hover:underline"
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
