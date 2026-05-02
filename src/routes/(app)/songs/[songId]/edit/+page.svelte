<script lang="ts">
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import { getFirebaseDb, getFirebaseStorage } from '$lib/firebase/client';
	import { firebaseUser } from '$lib/stores/auth';
	import { getSong, updateSong, setSongDocument } from '$lib/services/songs';
	import { uploadSongAudio, uploadSongNotation } from '$lib/services/mediaUpload';
	import { validateReference } from '$lib/validation/song';
	import type { Song, AccompanimentEntry } from '$lib/models/schema';
	import Trash2 from 'lucide-svelte/icons/trash-2';
	import Plus from 'lucide-svelte/icons/plus';

	const songId = $derived($page.params.songId ?? '');

	let song = $state<Song | null>(null);
	let err = $state<string | null>(null);
	let busy = $state(false);

	let title = $state('');
	let genre = $state<'carnatic' | 'film'>('carnatic');
	let ragam = $state('');
	let thaalam = $state('');
	let composer = $state('');
	let musicDirector = $state('');
	let movie = $state('');
	let decade = $state('');
	let uniqueness = $state('');
	let notes = $state('');
	let refUrl = $state('');
	let refTitle = $state('');

	let acc = $state<{ id: string; role: string; artistName: string }[]>([]);

	$effect(() => {
		let cancelled = false;
		(async () => {
			const id = songId;
			if (!id) {
				song = null;
				return;
			}
			const s = await getSong(getFirebaseDb(), id);
			if (cancelled) return;
			song = s;
			if (!s) return;
			title = s.title;
			genre = s.genre;
			ragam = s.ragam ?? '';
			thaalam = s.thaalam ?? '';
			composer = s.composer ?? '';
			musicDirector = s.musicDirector ?? '';
			movie = s.movie ?? '';
			decade = s.decade ?? '';
			uniqueness = s.uniqueness ?? '';
			notes = s.notes ?? '';
			acc = Object.entries(s.accompaniment ?? {}).map(([id, v]) => ({
				id,
				role: v.role,
				artistName: v.artistName
			}));
		})();
		return () => {
			cancelled = true;
		};
	});

	function accRecord(): Record<string, AccompanimentEntry> {
		const o: Record<string, AccompanimentEntry> = {};
		for (const row of acc) {
			if (!row.role.trim() || !row.artistName.trim()) continue;
			o[row.id] = { role: row.role.trim(), artistName: row.artistName.trim() };
		}
		return o;
	}

	async function saveMeta() {
		if (!songId || !song || !$firebaseUser) return;
		err = null;
		busy = true;
		try {
			await updateSong(getFirebaseDb(), songId, $firebaseUser.uid, {
				genre,
				title,
				ragam,
				thaalam,
				composer,
				musicDirector,
				movie,
				decade,
				uniqueness,
				notes,
				accompaniment: accRecord()
			}, song);
			song = await getSong(getFirebaseDb(), songId);
		} catch (e) {
			err = e instanceof Error ? e.message : 'Save failed';
		} finally {
			busy = false;
		}
	}

	async function onAudio(ev: Event) {
		const t = ev.target as HTMLInputElement;
		const file = t.files?.[0];
		t.value = '';
		if (!songId || !file || !song || !$firebaseUser) return;
		if (song.ownerId !== $firebaseUser.uid) return;
		busy = true;
		try {
			const meta = await uploadSongAudio(getFirebaseStorage(), song.ownerId, songId, file);
			const mid = crypto.randomUUID?.() ?? `${Date.now()}`;
			const next = {
				...song,
				media: {
					...song.media,
					audio: { ...song.media.audio, [mid]: { ...meta, uploadedAt: Date.now() } }
				},
				updatedAt: Date.now()
			};
			await setSongDocument(getFirebaseDb(), songId, next);
			song = next;
		} catch (e) {
			err = e instanceof Error ? e.message : 'Upload failed';
		} finally {
			busy = false;
		}
	}

	async function onNotation(ev: Event) {
		const t = ev.target as HTMLInputElement;
		const file = t.files?.[0];
		t.value = '';
		if (!songId || !file || !song || !$firebaseUser) return;
		busy = true;
		try {
			const meta = await uploadSongNotation(getFirebaseStorage(), song.ownerId, songId, file);
			const mid = crypto.randomUUID?.() ?? `${Date.now()}`;
			const next = {
				...song,
				media: {
					...song.media,
					notation: { ...song.media.notation, [mid]: { ...meta, uploadedAt: Date.now() } }
				},
				updatedAt: Date.now()
			};
			await setSongDocument(getFirebaseDb(), songId, next);
			song = next;
		} catch (e) {
			err = e instanceof Error ? e.message : 'Upload failed';
		} finally {
			busy = false;
		}
	}

	async function addReference() {
		if (!songId || !song || !$firebaseUser) return;
		err = null;
		busy = true;
		try {
			const r = validateReference(refUrl, refTitle);
			const rid = crypto.randomUUID?.() ?? `${Date.now()}`;
			const next = {
				...song,
				media: {
					...song.media,
					references: { ...song.media.references, [rid]: r }
				},
				updatedAt: Date.now()
			};
			await setSongDocument(getFirebaseDb(), songId, next);
			song = next;
			refUrl = '';
			refTitle = '';
		} catch (e) {
			err = e instanceof Error ? e.message : 'Invalid link';
		} finally {
			busy = false;
		}
	}

	function addAccRow() {
		acc = [...acc, { id: crypto.randomUUID?.() ?? `a-${Date.now()}`, role: '', artistName: '' }];
	}

	function removeAcc(i: number) {
		acc = acc.filter((_, j) => j !== i);
	}
</script>

{#if !song}
	<p class="py-24 text-center text-on-surface-variant">Loading…</p>
{:else if song.ownerId !== $firebaseUser?.uid}
	<p class="text-error">You cannot edit this song.</p>
{:else}
	<div class="mx-auto max-w-3xl pb-24">
		<header class="mb-8 flex items-center justify-between gap-4">
			<button type="button" class="text-sm text-primary hover:underline" onclick={() => goto(`/songs/${songId}`)}>
				Back
			</button>
			<h1 class="font-display text-2xl text-primary">Edit song</h1>
			<div class="w-16"></div>
		</header>

		{#if err}
			<p class="mb-6 rounded-xl border border-error/40 bg-error/10 p-4 text-sm text-error">{err}</p>
		{/if}

		<section class="glass-panel mb-8 rounded-2xl p-6">
			<p class="label-caps mb-4">Metadata</p>
			<div class="flex flex-col gap-4">
				<input class="glass-input" bind:value={title} />
				<select class="glass-input" bind:value={genre}>
					<option value="carnatic">Carnatic</option>
					<option value="film">Film</option>
				</select>
				{#if genre === 'carnatic'}
					<input class="glass-input" placeholder="Composer" bind:value={composer} />
					<div class="grid gap-4 md:grid-cols-2">
						<input class="glass-input" placeholder="Ragam" bind:value={ragam} />
						<input class="glass-input" placeholder="Thaalam" bind:value={thaalam} />
					</div>
				{:else}
					<div class="grid gap-4 md:grid-cols-2">
						<input class="glass-input" placeholder="Movie" bind:value={movie} />
						<input class="glass-input" placeholder="Music director" bind:value={musicDirector} />
					</div>
					<input class="glass-input" placeholder="Decade" bind:value={decade} />
				{/if}
				<textarea class="glass-input min-h-[100px] rounded-2xl" placeholder="Uniqueness" bind:value={uniqueness}
				></textarea>
				<textarea class="glass-input min-h-[140px] rounded-2xl" placeholder="Notes" bind:value={notes}></textarea>
			</div>
			<button
				type="button"
				class="mt-6 w-full rounded-full bg-primary py-3 text-sm font-semibold text-on-primary disabled:opacity-50"
				disabled={busy}
				onclick={saveMeta}
			>
				Save metadata
			</button>
		</section>

		<section class="glass-panel mb-8 rounded-2xl p-6">
			<p class="label-caps mb-4">Source media</p>
			<p class="mb-4 text-xs text-on-surface-variant">MP3 / WAV / FLAC. Files are stored under your account (owner-only download).</p>
			<input type="file" accept="audio/mpeg,audio/wav,audio/flac,audio/x-wav" class="text-sm" onchange={onAudio} disabled={busy} />
			<p class="label-caps mb-4 mt-8">Notation (PDF / image)</p>
			<input type="file" accept=".pdf,image/*" class="text-sm" onchange={onNotation} disabled={busy} />
		</section>

		<section class="glass-panel mb-8 rounded-2xl p-6">
			<p class="label-caps mb-4">Reference links (shareable)</p>
			<div class="flex flex-col gap-3 sm:flex-row">
				<input class="glass-input flex-1" placeholder="https://…" bind:value={refUrl} />
				<input class="glass-input flex-1" placeholder="Title" bind:value={refTitle} />
				<button
					type="button"
					class="rounded-full bg-secondary-container px-5 py-3 text-sm font-semibold text-on-secondary-container disabled:opacity-50"
					disabled={busy}
					onclick={addReference}
				>
					Add
				</button>
			</div>
		</section>

		<section class="glass-panel rounded-2xl p-6">
			<div class="mb-4 flex items-center justify-between">
				<p class="label-caps">Accompaniment</p>
				<button
					type="button"
					class="inline-flex items-center gap-1 rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold text-primary"
					onclick={addAccRow}
				>
					<Plus class="h-3 w-3" aria-hidden="true" /> Row
				</button>
			</div>
			<div class="space-y-3">
				{#each acc as row, i (row.id)}
					<div class="flex flex-wrap items-end gap-2 rounded-xl border border-white/10 bg-black/20 p-3">
						<input class="glass-input flex-1 min-w-[120px]" placeholder="Role" bind:value={row.role} />
						<input class="glass-input flex-1 min-w-[120px]" placeholder="Artist" bind:value={row.artistName} />
						<button type="button" class="p-2 text-error" onclick={() => removeAcc(i)} aria-label="Remove row">
							<Trash2 class="h-4 w-4" />
						</button>
					</div>
				{/each}
			</div>
			<button
				type="button"
				class="mt-6 w-full rounded-full border border-white/20 py-3 text-sm font-semibold text-on-surface disabled:opacity-50"
				disabled={busy}
				onclick={saveMeta}
			>
				Save ensemble
			</button>
		</section>
	</div>
{/if}
