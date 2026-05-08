<script lang="ts">
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import { getFirebaseDb, getFirebaseStorage } from '$lib/firebase/client';
	import { firebaseUser } from '$lib/stores/auth';
	import { getFilmSong, updateFilmSong } from '$lib/services/filmSongs';
	import { optionalDocRef } from '$lib/firestore/docRefs';
	import { COL } from '$lib/firestore/collections';
	import type { FilmSong, FilmAttachment, FilmMp3File, FilmAccompaniment } from '$lib/models/schema';
	import SearchRefDropdown from '$lib/components/SearchRefDropdown.svelte';
	import AutoExpandTextarea from '$lib/components/AutoExpandTextarea.svelte';
	import DecadeCombobox from '$lib/components/DecadeCombobox.svelte';
	import { FILM_DECADES } from '$lib/data/decades';
	import MultiAudioUpload from '$lib/components/MultiAudioUpload.svelte';
	import MultiFileUploadProgress from '$lib/components/MultiFileUploadProgress.svelte';
	import UploadProgressBars from '$lib/components/UploadProgressBars.svelte';
	import RefLinksInput from '$lib/components/RefLinksInput.svelte';
	import {
		uploadFilmAudio,
		uploadFilmAttachment,
		uploadFilmAccompanimentNotes
	} from '$lib/services/mediaUpload';
	import Trash2 from 'lucide-svelte/icons/trash-2';
	import Plus from 'lucide-svelte/icons/plus';

	const songId = $derived($page.params.songId ?? '');

	let song = $state<FilmSong | null>(null);
	let err = $state<string | null>(null);
	let busy = $state(false);

	let songName = $state('');
	let decade = $state('');
	let movieId = $state<string | null>(null);
	let ragamId = $state<string | null>(null);
	let thaalamId = $state<string | null>(null);
	let musicDirectorId = $state<string | null>(null);
	let uniqueness = $state('');
	let notes = $state('');
	let tagsRaw = $state('');
	let refLinks = $state<string[]>([]);
	let mp3Files = $state<FilmMp3File[]>([]);
	let attachments = $state<FilmAttachment[]>([]);
	let accompaniments = $state<FilmAccompaniment[]>([]);
	let accUploadProgress = $state<{ rowIndex: number; name: string; pct: number } | null>(null);

	function refId(ref: unknown): string | null {
		if (ref && typeof ref === 'object' && 'id' in ref && typeof (ref as { id: string }).id === 'string') {
			return (ref as { id: string }).id;
		}
		return null;
	}

	$effect(() => {
		let cancelled = false;
		(async () => {
			const id = songId;
			if (!id) return;
			const s = await getFilmSong(getFirebaseDb(), id);
			if (cancelled) return;
			song = s;
			if (!s) return;
			songName = s.songName;
			decade = s.decade ?? '';
			movieId = refId(s.movieRef);
			ragamId = refId(s.ragamRef);
			thaalamId = refId(s.thaalamRef);
			musicDirectorId = refId(s.musicDirectorRef);
			uniqueness = s.uniqueness ?? '';
			notes = s.notes ?? '';
			tagsRaw = (s.tags ?? []).join(', ');
			refLinks = [...(s.refLinks ?? [])];
			mp3Files = [...(s.mp3Files ?? [])];
			attachments = [...(s.attachments ?? [])];
			accompaniments = [...(s.accompaniments ?? [])];
		})();
		return () => {
			cancelled = true;
		};
	});

	function tags(): string[] {
		return tagsRaw
			.split(/[,]+/)
			.map((t) => t.trim())
			.filter(Boolean);
	}

	function payload(db: ReturnType<typeof getFirebaseDb>): FilmSong | null {
		const s = song;
		const u = $firebaseUser;
		if (!s || !u) return null;
		const dec = decade.trim();
		return {
			...s,
			songName: songName.trim(),
			decade: dec,
			movieRef: optionalDocRef(db, COL.movies, movieId),
			ragamRef: optionalDocRef(db, COL.ragams, ragamId),
			thaalamRef: optionalDocRef(db, COL.thaalams, thaalamId),
			musicDirectorRef: optionalDocRef(db, COL.musicDirectors, musicDirectorId),
			uniqueness: uniqueness.trim(),
			notes: notes.trim(),
			tags: tags(),
			refLinks,
			mp3Files,
			attachments,
			accompaniments: accompaniments.filter((a) => a.instrument.trim() && a.notesFileUrl.trim()),
			updatedAt: Date.now()
		};
	}

	async function save() {
		err = null;
		const u = $firebaseUser;
		const db = getFirebaseDb();
		const p = payload(db);
		if (!u || !p || !songId) return;
		if (!p.songName) {
			err = 'Song name is required';
			return;
		}
		if (!p.decade) {
			err = 'Decade is required';
			return;
		}
		if (!FILM_DECADES.includes(p.decade as (typeof FILM_DECADES)[number])) {
			err = 'Decade must be Vintage, Retro, or Latest';
			return;
		}
		busy = true;
		try {
			await updateFilmSong(db, songId, u.uid, p);
			song = await getFilmSong(db, songId);
		} catch (e) {
			err = e instanceof Error ? e.message : 'Save failed';
		} finally {
			busy = false;
		}
	}

	function removeAttachment(i: number) {
		attachments = attachments.filter((_, j) => j !== i);
	}

	function addAcc() {
		accompaniments = [...accompaniments, { instrument: '', notesFileUrl: '' }];
	}

	async function uploadAccNotes(i: number, ev: Event) {
		const input = ev.target as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		const u = $firebaseUser;
		const s = song;
		if (!file || !u || !s || !songId) return;
		accUploadProgress = { rowIndex: i, name: file.name, pct: 0 };
		try {
			const url = await uploadFilmAccompanimentNotes(
				getFirebaseStorage(),
				u.uid,
				songId,
				file,
				(pct) => {
					const cur = accUploadProgress;
					if (cur?.rowIndex === i) accUploadProgress = { ...cur, pct };
				}
			);
			const next = [...accompaniments];
			next[i] = { ...next[i], notesFileUrl: url };
			accompaniments = next;
		} catch (e) {
			err = e instanceof Error ? e.message : 'Upload failed';
		} finally {
			accUploadProgress = null;
		}
	}

	function removeAcc(i: number) {
		accompaniments = accompaniments.filter((_, j) => j !== i);
	}
</script>

{#if !song}
	<p class="py-24 text-center text-on-surface-variant">Loading…</p>
{:else if song.ownerId !== $firebaseUser?.uid}
	<p class="text-error">You cannot edit this song.</p>
{:else}
	{@const ownerId = song.ownerId}
	<div class="mx-auto max-w-3xl pb-24">
		<header class="mb-8 flex items-center justify-between gap-4">
			<button type="button" class="text-sm text-primary hover:underline" onclick={() => goto(`/film-songs/${songId}`)}>
				Back
			</button>
			<h1 class="font-display text-2xl text-primary">Edit film song</h1>
			<div class="w-16"></div>
		</header>

		{#if err}
			<p class="mb-6 rounded-xl border border-error/40 bg-error/10 p-4 text-sm text-error">{err}</p>
		{/if}

		<section class="glass-panel mb-8 space-y-6 rounded-2xl p-6">
			<p class="label-caps">Metadata</p>
			<div>
				<p class="label-caps mb-1 pl-1">Song name *</p>
				<input class="glass-input" bind:value={songName} />
			</div>
			<DecadeCombobox bind:value={decade} required />
			<SearchRefDropdown collection="movies" {ownerId} label="Movie" bind:valueId={movieId} allowInlineCreate />
			<SearchRefDropdown collection="ragams" {ownerId} label="Ragam" bind:valueId={ragamId} allowInlineCreate />
			<SearchRefDropdown collection="thaalams" {ownerId} label="Thaalam" bind:valueId={thaalamId} allowInlineCreate />
			<SearchRefDropdown
				collection="musicDirectors"
				{ownerId}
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
				<AutoExpandTextarea bind:value={notes} rows={5} />
			</div>
			<div>
				<p class="label-caps mb-1 pl-1">Tags</p>
				<input class="glass-input" bind:value={tagsRaw} />
			</div>
			<button type="button" class="w-full rounded-full bg-primary py-3 text-sm font-semibold text-on-primary disabled:opacity-50" disabled={busy} onclick={save}>
				Save metadata
			</button>
		</section>

		<section class="glass-panel mb-8 rounded-2xl p-6">
			<RefLinksInput bind:urls={refLinks} disabled={busy} />
			<button type="button" class="mt-6 w-full rounded-full border border-white/20 py-3 text-sm disabled:opacity-50" disabled={busy} onclick={save}>
				Save links
			</button>
		</section>

		<section class="glass-panel mb-8 rounded-2xl p-6">
			<p class="label-caps mb-4">MP3 / audio</p>
			<MultiAudioUpload
				bind:items={mp3Files}
				disabled={busy}
				onUploadFile={(file, onProgress) =>
					uploadFilmAudio(getFirebaseStorage(), ownerId, songId, file, onProgress)}
			/>
			{#each mp3Files as m, i (m.url + String(i))}
				<div class="mt-4 rounded-xl border border-white/10 bg-black/15 p-4 space-y-2">
					<input class="glass-input text-sm" placeholder="Title" value={m.title} oninput={(e) => {
						const v = (e.target as HTMLInputElement).value;
						mp3Files = mp3Files.map((x, j) => (j === i ? { ...x, title: v } : x));
					}} />
					<textarea
						class="glass-input min-h-[72px] rounded-xl text-sm"
						placeholder="Description"
						value={m.desc ?? ''}
						oninput={(e) => {
							const v = (e.target as HTMLTextAreaElement).value;
							mp3Files = mp3Files.map((x, j) => (j === i ? { ...x, desc: v } : x));
						}}
					></textarea>
				</div>
			{/each}
			<button type="button" class="mt-4 w-full rounded-full border border-white/20 py-3 text-sm disabled:opacity-50" disabled={busy} onclick={save}>
				Save audio & captions
			</button>
		</section>

		<section class="glass-panel mb-8 rounded-2xl p-6">
			<p class="label-caps mb-4">Attachments</p>
			<MultiFileUploadProgress
				accept="*/*"
				disabled={busy}
				uploadFn={async (file, onProgress) => {
					const u = $firebaseUser;
					if (!u || !songId) return;
					const meta = await uploadFilmAttachment(getFirebaseStorage(), u.uid, songId, file, onProgress);
					attachments = [...attachments, meta];
					const db = getFirebaseDb();
					const p = payload(db);
					if (p)
						await updateFilmSong(db, songId, u.uid, {
							...p,
							attachments: [...attachments],
							updatedAt: Date.now()
						});
				}}
				onBatchComplete={async () => {
					song = await getFilmSong(getFirebaseDb(), songId);
				}}
			/>
			<ul class="mt-4 space-y-2">
				{#each attachments as a, i (a.url + String(i))}
					<li class="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm">
						<span class="truncate">{a.type}</span>
						<a href={a.url} class="text-primary hover:underline" target="_blank" rel="noreferrer">Open</a>
						<button type="button" class="p-2 text-error" onclick={() => removeAttachment(i)} aria-label="Remove">
							<Trash2 class="h-4 w-4" />
						</button>
					</li>
				{/each}
			</ul>
			<button type="button" class="mt-4 w-full rounded-full border border-white/20 py-3 text-sm disabled:opacity-50" disabled={busy} onclick={save}>
				Save attachments list
			</button>
		</section>

		<section class="glass-panel rounded-2xl p-6">
			<div class="mb-4 flex items-center justify-between">
				<p class="label-caps">Accompaniment (instrument + notes file)</p>
				<button type="button" class="inline-flex items-center gap-1 rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold text-primary" onclick={addAcc}>
					<Plus class="h-3 w-3" aria-hidden="true" /> Row
				</button>
			</div>
			<div class="space-y-4">
				{#each accompaniments as row, i (i)}
					<div class="rounded-xl border border-white/10 bg-black/20 p-4 space-y-2">
						<input
							class="glass-input"
							placeholder="Instrument"
							value={row.instrument}
							oninput={(e) => {
								const v = (e.target as HTMLInputElement).value;
								accompaniments = accompaniments.map((r, j) => (j === i ? { ...r, instrument: v } : r));
							}}
						/>
						{#if row.notesFileUrl}
							<a href={row.notesFileUrl} class="text-sm text-secondary hover:underline" target="_blank" rel="noreferrer">Open notes file</a>
						{/if}
						<input type="file" class="text-xs" disabled={busy} onchange={(e) => uploadAccNotes(i, e)} />
						{#if accUploadProgress?.rowIndex === i}
							<UploadProgressBars
								entries={[
									{ id: 'acc-notes', name: accUploadProgress.name, pct: accUploadProgress.pct }
								]}
							/>
						{/if}
						<button type="button" class="text-xs text-error" onclick={() => removeAcc(i)}>Remove row</button>
					</div>
				{/each}
			</div>
			<button type="button" class="mt-6 w-full rounded-full border border-white/20 py-3 text-sm disabled:opacity-50" disabled={busy} onclick={save}>
				Save accompaniment
			</button>
		</section>
	</div>
{/if}
