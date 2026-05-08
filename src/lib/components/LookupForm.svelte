<script lang="ts">
	import { goto } from '$app/navigation';
	import { getFirebaseDb } from '$lib/firebase/client';
	import type { LookupCollection } from '$lib/firestore/collections';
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

	let titleOrName = $state('');
	let description = $state('');

	$effect(() => {
		const row = initial;
		if (!row) return;
		switch (kind) {
			case 'movies':
				titleOrName = (row as { title?: string }).title ?? '';
				description = (row as { description?: string }).description ?? '';
				break;
			case 'songTypes':
				titleOrName = (row as { name?: string; categoryName?: string }).name ?? (row as { categoryName?: string }).categoryName ?? '';
				description = (row as { description?: string }).description ?? '';
				break;
			case 'moods':
				titleOrName = (row as { name?: string; moodName?: string }).name ?? (row as { moodName?: string }).moodName ?? '';
				description = (row as { description?: string }).description ?? '';
				break;
			default:
				titleOrName = (row as { name?: string }).name ?? '';
				description = (row as { description?: string }).description ?? '';
				break;
		}
	});

	async function submit() {
		err = null;
		const text = titleOrName.trim();
		if (!text) {
			err = kind === 'movies' ? 'Title is required' : 'Name is required';
			return;
		}
		busy = true;
		const db = getFirebaseDb();
		try {
			switch (kind) {
				case 'ragams':
					await saveRagam(db, ownerId, existingId, { name: text, description: description.trim() || undefined });
					break;
				case 'thaalams':
					await saveThaalam(db, ownerId, existingId, { name: text, description: description.trim() || undefined });
					break;
				case 'composers':
					await saveComposer(db, ownerId, existingId, { name: text, description: description.trim() || undefined });
					break;
				case 'songTypes':
					await saveSongType(db, ownerId, existingId, { name: text, description: description.trim() || undefined });
					break;
				case 'teachers':
					await saveTeacher(db, ownerId, existingId, { name: text, description: description.trim() || undefined });
					break;
				case 'musicDirectors':
					await saveMusicDirector(db, ownerId, existingId, { name: text, description: description.trim() || undefined });
					break;
				case 'actors':
					await saveActor(db, ownerId, existingId, { name: text, description: description.trim() || undefined });
					break;
				case 'moods':
					await saveMood(db, ownerId, existingId, { name: text, description: description.trim() || undefined });
					break;
				case 'movies':
					await saveMovie(db, ownerId, existingId, {
						title: text,
						description: description.trim() || undefined
					});
					break;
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

	<input class="glass-input" placeholder={kind === 'movies' ? 'Title *' : 'Name *'} bind:value={titleOrName} />
	<textarea
		class="glass-input min-h-[120px] rounded-2xl"
		placeholder="Description (optional)"
		bind:value={description}
	></textarea>

	<button
		type="button"
		class="w-full rounded-full bg-primary py-3 text-sm font-semibold text-on-primary disabled:opacity-50"
		disabled={busy}
		onclick={submit}
	>
		{existingId ? 'Save' : 'Create'}
	</button>
</div>
