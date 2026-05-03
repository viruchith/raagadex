<script lang="ts">
	import { goto } from '$app/navigation';
	import { getFirebaseDb } from '$lib/firebase/client';
	import { doc } from 'firebase/firestore';
	import { COL, type LookupCollection } from '$lib/firestore/collections';
	import SearchRefDropdown from '$lib/components/SearchRefDropdown.svelte';
	import {
		saveRagam,
		saveThaalam,
		saveComposer,
		saveSongType,
		saveTeacher,
		saveMusicDirector,
		saveActor,
		saveMood,
		saveMovie,
		type LookupDoc
	} from '$lib/services/lookups';

	let {
		kind,
		ownerId,
		existingId = null,
		initial = null
	}: {
		kind: LookupCollection;
		ownerId: string;
		existingId?: string | null;
		initial?: LookupDoc | null;
	} = $props();

	let busy = $state(false);
	let err = $state<string | null>(null);

	let name = $state('');
	let details = $state('');
	let beats = $state('');
	let bio = $state('');
	let categoryName = $state('');
	let teacherId = $state('');
	let moodName = $state('');
	let title = $state('');
	let musicDirectorId = $state<string | null>(null);
	let actorIds = $state<string[]>([]);
	let draftActorId = $state<string | null>(null);

	$effect(() => {
		const row = initial;
		if (!row) return;
		switch (kind) {
			case 'ragams':
				name = (row as { name?: string }).name ?? '';
				details = (row as { details?: string }).details ?? '';
				break;
			case 'thaalams':
				name = (row as { name?: string }).name ?? '';
				beats = (row as { beats?: string }).beats ?? '';
				break;
			case 'composers':
				name = (row as { name?: string }).name ?? '';
				bio = (row as { bio?: string }).bio ?? '';
				break;
			case 'songTypes':
				categoryName = (row as { categoryName?: string }).categoryName ?? '';
				break;
			case 'teachers':
				name = (row as { name?: string }).name ?? '';
				teacherId = (row as { teacherId?: string }).teacherId ?? '';
				break;
			case 'musicDirectors':
			case 'actors':
				name = (row as { name?: string }).name ?? '';
				break;
			case 'moods':
				moodName = (row as { moodName?: string }).moodName ?? '';
				break;
			case 'movies':
				title = (row as { title?: string }).title ?? '';
				{
					const m = row as { musicDirectorRef?: { id?: string }; actorRefs?: { id: string }[] };
					musicDirectorId = m.musicDirectorRef?.id ?? null;
					actorIds = (m.actorRefs ?? []).map((r) => r.id);
				}
				break;
		}
	});

	function addActor() {
		const id = draftActorId;
		draftActorId = null;
		if (!id || actorIds.includes(id)) return;
		actorIds = [...actorIds, id];
	}

	function removeActor(i: number) {
		actorIds = actorIds.filter((_, j) => j !== i);
	}

	async function submit() {
		err = null;
		busy = true;
		const db = getFirebaseDb();
		try {
			switch (kind) {
				case 'ragams':
					await saveRagam(db, ownerId, existingId, { name: name.trim(), details: details.trim() || undefined });
					break;
				case 'thaalams':
					await saveThaalam(db, ownerId, existingId, { name: name.trim(), beats: beats.trim() || undefined });
					break;
				case 'composers':
					await saveComposer(db, ownerId, existingId, { name: name.trim(), bio: bio.trim() || undefined });
					break;
				case 'songTypes':
					await saveSongType(db, ownerId, existingId, { categoryName: categoryName.trim() });
					break;
				case 'teachers':
					await saveTeacher(db, ownerId, existingId, {
						name: name.trim(),
						teacherId: teacherId.trim()
					});
					break;
				case 'musicDirectors':
					await saveMusicDirector(db, ownerId, existingId, { name: name.trim() });
					break;
				case 'actors':
					await saveActor(db, ownerId, existingId, { name: name.trim() });
					break;
				case 'moods':
					await saveMood(db, ownerId, existingId, { moodName: moodName.trim() });
					break;
				case 'movies': {
					if (!musicDirectorId) throw new Error('Music director is required');
					const mdRef = doc(db, COL.musicDirectors, musicDirectorId);
					const refs = actorIds.map((id) => doc(db, COL.actors, id));
					await saveMovie(db, ownerId, existingId, {
						title: title.trim(),
						musicDirectorRef: mdRef,
						actorRefs: refs
					});
					break;
				}
			}
			await goto(`/lookups/${kind}`);
		} catch (e) {
			err = e instanceof Error ? e.message : 'Save failed';
		} finally {
			busy = false;
		}
	}
</script>

<div class="mx-auto max-w-xl space-y-6">
	{#if err}
		<p class="rounded-xl border border-error/40 bg-error/10 p-4 text-sm text-error">{err}</p>
	{/if}

	{#if kind === 'ragams'}
		<input class="glass-input" placeholder="Name *" bind:value={name} />
		<textarea class="glass-input min-h-[100px] rounded-2xl" placeholder="Details" bind:value={details}></textarea>
	{:else if kind === 'thaalams'}
		<input class="glass-input" placeholder="Name *" bind:value={name} />
		<input class="glass-input" placeholder="Beats" bind:value={beats} />
	{:else if kind === 'composers'}
		<input class="glass-input" placeholder="Name *" bind:value={name} />
		<textarea class="glass-input min-h-[120px] rounded-2xl" placeholder="Bio" bind:value={bio}></textarea>
	{:else if kind === 'songTypes'}
		<input class="glass-input" placeholder="Category name *" bind:value={categoryName} />
	{:else if kind === 'teachers'}
		<input class="glass-input" placeholder="Name *" bind:value={name} />
		<input class="glass-input" placeholder="Teacher ID *" bind:value={teacherId} />
	{:else if kind === 'musicDirectors' || kind === 'actors'}
		<input class="glass-input" placeholder="Name *" bind:value={name} />
	{:else if kind === 'moods'}
		<input class="glass-input" placeholder="Mood name *" bind:value={moodName} />
	{:else if kind === 'movies'}
		<input class="glass-input" placeholder="Title *" bind:value={title} />
		<SearchRefDropdown
			collection="musicDirectors"
			{ownerId}
			label="Music director"
			bind:valueId={musicDirectorId}
			required
		/>
		<div class="rounded-2xl border border-white/10 bg-black/20 p-4">
			<p class="label-caps mb-3">Actors</p>
			<div class="flex flex-wrap gap-2 mb-3">
				{#each actorIds as aid, i (aid)}
					<span class="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm">
						{aid.slice(0, 8)}…
						<button type="button" class="text-error text-xs" onclick={() => removeActor(i)}>×</button>
					</span>
				{/each}
			</div>
			<div class="flex flex-col gap-2 sm:flex-row sm:items-end">
				<div class="flex-1">
					<SearchRefDropdown collection="actors" {ownerId} label="Add actor" bind:valueId={draftActorId} />
				</div>
				<button type="button" class="rounded-full bg-secondary-container px-4 py-3 text-sm font-semibold text-on-secondary-container" onclick={addActor}>Add</button>
			</div>
		</div>
	{/if}

	<button
		type="button"
		class="w-full rounded-full bg-primary py-3 text-sm font-semibold text-on-primary disabled:opacity-50"
		disabled={busy}
		onclick={submit}
	>
		{existingId ? 'Save' : 'Create'}
	</button>
</div>
