<script lang="ts">
	import { goto } from '$app/navigation';
	import { getFirebaseDb } from '$lib/firebase/client';
	import { firebaseUser } from '$lib/stores/auth';
	import { createFilmSong } from '$lib/services/filmSongs';
	import { emptyFilmSong } from '$lib/services/songPayloads';
	import { optionalDocRef } from '$lib/firestore/docRefs';
	import { COL } from '$lib/firestore/collections';
	import SearchRefDropdown from '$lib/components/SearchRefDropdown.svelte';
	import AutoExpandTextarea from '$lib/components/AutoExpandTextarea.svelte';
	import DecadeCombobox from '$lib/components/DecadeCombobox.svelte';
	import { FILM_DECADES } from '$lib/data/decades';

	let songName = $state('');
	let decade = $state('');
	let movieId = $state<string | null>(null);
	let ragamId = $state<string | null>(null);
	let thaalamId = $state<string | null>(null);
	let musicDirectorId = $state<string | null>(null);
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
		const dec = decade.trim();
		if (!name) {
			err = 'Song name is required';
			return;
		}
		if (!dec) {
			err = 'Decade is required';
			return;
		}
		if (!FILM_DECADES.includes(dec as (typeof FILM_DECADES)[number])) {
			err = 'Decade must be Vintage, Retro, or Latest';
			return;
		}
		busy = true;
		const db = getFirebaseDb();
		try {
			const base = emptyFilmSong(u.uid, name, dec);
			const payload: typeof base = {
				...base,
				movieRef: optionalDocRef(db, COL.movies, movieId),
				ragamRef: optionalDocRef(db, COL.ragams, ragamId),
				thaalamRef: optionalDocRef(db, COL.thaalams, thaalamId),
				musicDirectorRef: optionalDocRef(db, COL.musicDirectors, musicDirectorId),
				uniqueness: uniqueness.trim(),
				notes: notes.trim(),
				tags: tags()
			};
			const id = await createFilmSong(db, u.uid, payload);
			await goto(`/film-songs/${id}/edit`);
		} catch (e) {
			err = e instanceof Error ? e.message : 'Failed';
		} finally {
			busy = false;
		}
	}
</script>

<div class="mx-auto max-w-2xl pb-16">
	<button type="button" class="mb-6 text-sm text-primary hover:underline" onclick={() => goto('/library')}>← Library</button>
	<h1 class="font-display mb-8 text-3xl text-primary">New film song</h1>
	{#if err}
		<p class="mb-4 rounded-xl border border-error/40 bg-error/10 p-4 text-sm text-error">{err}</p>
	{/if}
	{#if $firebaseUser}
		<div class="glass-panel space-y-6 rounded-2xl p-6">
			<div>
				<p class="label-caps mb-1 pl-1">Song name *</p>
				<input class="glass-input" bind:value={songName} />
			</div>
			<DecadeCombobox bind:value={decade} required />
			<SearchRefDropdown
				collection="movies"
				ownerId={$firebaseUser.uid}
				label="Movie"
				bind:valueId={movieId}
				allowInlineCreate
			/>
			<SearchRefDropdown
				collection="ragams"
				ownerId={$firebaseUser.uid}
				label="Ragam"
				bind:valueId={ragamId}
				allowInlineCreate
			/>
			<SearchRefDropdown
				collection="thaalams"
				ownerId={$firebaseUser.uid}
				label="Thaalam"
				bind:valueId={thaalamId}
				allowInlineCreate
			/>
			<SearchRefDropdown
				collection="musicDirectors"
				ownerId={$firebaseUser.uid}
				label="Music director"
				bind:valueId={musicDirectorId}
				allowInlineCreate
			/>
			<div>
				<p class="label-caps mb-1 pl-1">Uniqueness</p>
				<AutoExpandTextarea bind:value={uniqueness} />
			</div>
			<div>
				<p class="label-caps mb-1 pl-1">Notes</p>
				<AutoExpandTextarea bind:value={notes} rows={4} />
			</div>
			<div>
				<p class="label-caps mb-1 pl-1">Tags</p>
				<input class="glass-input" bind:value={tagsRaw} />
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
