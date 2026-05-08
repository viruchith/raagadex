<script lang="ts">
	import { goto } from '$app/navigation';
	import { getFirebaseDb } from '$lib/firebase/client';
	import { firebaseUser } from '$lib/stores/auth';
	import { createCarnaticSong } from '$lib/services/carnaticSongs';
	import { emptyCarnaticSong } from '$lib/services/songPayloads';
	import { optionalDocRef } from '$lib/firestore/docRefs';
	import { COL } from '$lib/firestore/collections';
	import SearchRefDropdown from '$lib/components/SearchRefDropdown.svelte';
	import AutoExpandTextarea from '$lib/components/AutoExpandTextarea.svelte';

	let songName = $state('');
	let ragamId = $state<string | null>(null);
	let thaalamId = $state<string | null>(null);
	let composerId = $state<string | null>(null);
	let songTypeId = $state<string | null>(null);
	let teacherId = $state<string | null>(null);
	let moodId = $state<string | null>(null);
	let uniqueness = $state('');
	let notes = $state('');
	let tagsRaw = $state('');
	let err = $state<string | null>(null);
	let busy = $state(false);

	function tags(): string[] {
		return tagsRaw
			.split(/[,]+/)
			.map((t) => t.trim())
			.filter(Boolean);
	}

	async function submit() {
		err = null;
		const u = $firebaseUser;
		if (!u) return;
		const name = songName.trim();
		if (!name) {
			err = 'Song name is required';
			return;
		}
		busy = true;
		const db = getFirebaseDb();
		try {
			const base = emptyCarnaticSong(u.uid, name);
			const payload: typeof base = {
				...base,
				ragamRef: optionalDocRef(db, COL.ragams, ragamId),
				thaalamRef: optionalDocRef(db, COL.thaalams, thaalamId),
				composerRef: optionalDocRef(db, COL.composers, composerId),
				songTypeRef: optionalDocRef(db, COL.songTypes, songTypeId),
				teacherRef: optionalDocRef(db, COL.teachers, teacherId),
				moodRef: optionalDocRef(db, COL.moods, moodId),
				uniqueness: uniqueness.trim(),
				notes: notes.trim(),
				tags: tags()
			};
			const id = await createCarnaticSong(db, u.uid, payload);
			await goto(`/carnatic-songs/${id}/edit`);
		} catch (e) {
			err = e instanceof Error ? e.message : 'Failed';
		} finally {
			busy = false;
		}
	}
</script>

<div class="mx-auto max-w-2xl pb-16">
	<button type="button" class="mb-6 text-sm text-primary hover:underline" onclick={() => goto('/library')}>← Library</button>
	<h1 class="font-display mb-8 text-3xl text-primary">New carnatic song</h1>
	{#if err}
		<p class="mb-4 rounded-xl border border-error/40 bg-error/10 p-4 text-sm text-error">{err}</p>
	{/if}
	{#if $firebaseUser}
		<div class="glass-panel space-y-6 rounded-2xl p-6">
			<div>
				<p class="label-caps mb-1 pl-1">Song name *</p>
				<input class="glass-input" bind:value={songName} />
			</div>
			<SearchRefDropdown collection="ragams" ownerId={$firebaseUser.uid} label="Ragam" bind:valueId={ragamId} allowInlineCreate />
			<SearchRefDropdown collection="thaalams" ownerId={$firebaseUser.uid} label="Thaalam" bind:valueId={thaalamId} allowInlineCreate />
			<SearchRefDropdown collection="composers" ownerId={$firebaseUser.uid} label="Composer" bind:valueId={composerId} allowInlineCreate />
			<SearchRefDropdown collection="songTypes" ownerId={$firebaseUser.uid} label="Song type" bind:valueId={songTypeId} allowInlineCreate />
			<SearchRefDropdown collection="teachers" ownerId={$firebaseUser.uid} label="Teacher" bind:valueId={teacherId} allowInlineCreate />
			<SearchRefDropdown collection="moods" ownerId={$firebaseUser.uid} label="Mood" bind:valueId={moodId} allowInlineCreate />
			<div>
				<p class="label-caps mb-1 pl-1">Uniqueness</p>
				<AutoExpandTextarea bind:value={uniqueness} placeholder="What makes this rendition distinct?" />
			</div>
			<div>
				<p class="label-caps mb-1 pl-1">Notes</p>
				<AutoExpandTextarea bind:value={notes} placeholder="Performance notes…" rows={4} />
			</div>
			<div>
				<p class="label-caps mb-1 pl-1">Tags (comma-separated)</p>
				<input class="glass-input" bind:value={tagsRaw} placeholder="tag1, tag2" />
			</div>
			<button
				type="button"
				class="w-full rounded-full bg-primary py-3 text-sm font-semibold text-on-primary disabled:opacity-50"
				disabled={busy}
				onclick={submit}
			>
				Create & continue to uploads
			</button>
		</div>
	{/if}
</div>
