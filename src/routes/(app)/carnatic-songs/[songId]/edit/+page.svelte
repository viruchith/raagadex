<script lang="ts">
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import { getFirebaseDb, getFirebaseStorage } from '$lib/firebase/client';
	import { firebaseUser } from '$lib/stores/auth';
	import { getCarnaticSong, updateCarnaticSong } from '$lib/services/carnaticSongs';
	import { optionalDocRef } from '$lib/firestore/docRefs';
	import { COL } from '$lib/firestore/collections';
	import type { CarnaticSong, CarnaticAttachment, CarnaticMp3File } from '$lib/models/schema';
	import SearchRefDropdown from '$lib/components/SearchRefDropdown.svelte';
	import AutoExpandTextarea from '$lib/components/AutoExpandTextarea.svelte';
	import MultiAudioUpload from '$lib/components/MultiAudioUpload.svelte';
	import MultiFileUploadProgress from '$lib/components/MultiFileUploadProgress.svelte';
	import { uploadCarnaticAudio, uploadCarnaticAttachment } from '$lib/services/mediaUpload';
	import Trash2 from 'lucide-svelte/icons/trash-2';

	const songId = $derived($page.params.songId ?? '');

	let song = $state<CarnaticSong | null>(null);
	let err = $state<string | null>(null);
	let busy = $state(false);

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
	let mp3Files = $state<CarnaticMp3File[]>([]);
	let attachments = $state<CarnaticAttachment[]>([]);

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
			const s = await getCarnaticSong(getFirebaseDb(), id);
			if (cancelled) return;
			song = s;
			if (!s) return;
			songName = s.songName;
			ragamId = refId(s.ragamRef);
			thaalamId = refId(s.thaalamRef);
			composerId = refId(s.composerRef);
			songTypeId = refId(s.songTypeRef);
			teacherId = refId(s.teacherRef);
			moodId = refId(s.moodRef);
			uniqueness = s.uniqueness ?? '';
			notes = s.notes ?? '';
			tagsRaw = (s.tags ?? []).join(', ');
			mp3Files = [...(s.mp3Files ?? [])];
			attachments = [...(s.attachments ?? [])];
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

	function payload(db: ReturnType<typeof getFirebaseDb>): CarnaticSong | null {
		const s = song;
		const u = $firebaseUser;
		if (!s || !u) return null;
		return {
			...s,
			songName: songName.trim(),
			ragamRef: optionalDocRef(db, COL.ragams, ragamId),
			thaalamRef: optionalDocRef(db, COL.thaalams, thaalamId),
			composerRef: optionalDocRef(db, COL.composers, composerId),
			songTypeRef: optionalDocRef(db, COL.songTypes, songTypeId),
			teacherRef: optionalDocRef(db, COL.teachers, teacherId),
			moodRef: optionalDocRef(db, COL.moods, moodId),
			uniqueness: uniqueness.trim(),
			notes: notes.trim(),
			tags: tags(),
			mp3Files,
			attachments,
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
		busy = true;
		try {
			await updateCarnaticSong(db, songId, u.uid, p);
			song = await getCarnaticSong(db, songId);
		} catch (e) {
			err = e instanceof Error ? e.message : 'Save failed';
		} finally {
			busy = false;
		}
	}

	function removeAttachment(i: number) {
		attachments = attachments.filter((_, j) => j !== i);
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
			<button type="button" class="text-sm text-primary hover:underline" onclick={() => goto(`/carnatic-songs/${songId}`)}>
				Back
			</button>
			<h1 class="font-display text-2xl text-primary">Edit carnatic song</h1>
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
			<SearchRefDropdown collection="ragams" {ownerId} label="Ragam" bind:valueId={ragamId} allowInlineCreate />
			<SearchRefDropdown collection="thaalams" {ownerId} label="Thaalam" bind:valueId={thaalamId} allowInlineCreate />
			<SearchRefDropdown collection="composers" {ownerId} label="Composer" bind:valueId={composerId} allowInlineCreate />
			<SearchRefDropdown collection="songTypes" {ownerId} label="Song type" bind:valueId={songTypeId} allowInlineCreate />
			<SearchRefDropdown collection="teachers" {ownerId} label="Teacher" bind:valueId={teacherId} allowInlineCreate />
			<SearchRefDropdown collection="moods" {ownerId} label="Mood" bind:valueId={moodId} allowInlineCreate />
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
			<button
				type="button"
				class="w-full rounded-full bg-primary py-3 text-sm font-semibold text-on-primary disabled:opacity-50"
				disabled={busy}
				onclick={save}
			>
				Save metadata
			</button>
		</section>

		<section class="glass-panel mb-8 rounded-2xl p-6">
			<p class="label-caps mb-4">MP3 / audio</p>
			<MultiAudioUpload
				bind:items={mp3Files}
				disabled={busy}
				onUploadFile={(file, onProgress) =>
					uploadCarnaticAudio(getFirebaseStorage(), ownerId, songId, file, onProgress)}
			/>
			<button
				type="button"
				class="mt-4 w-full rounded-full border border-white/20 py-3 text-sm font-semibold text-on-surface disabled:opacity-50"
				disabled={busy}
				onclick={save}
			>
				Save audio list
			</button>
		</section>

		<section class="glass-panel rounded-2xl p-6">
			<p class="label-caps mb-4">Attachments (PDF / docs)</p>
			<MultiFileUploadProgress
				accept=".pdf,.doc,.docx,image/*"
				disabled={busy}
				uploadFn={async (file, onProgress) => {
					const u = $firebaseUser;
					if (!u || !songId) return;
					const meta = await uploadCarnaticAttachment(
						getFirebaseStorage(),
						u.uid,
						songId,
						file,
						onProgress
					);
					attachments = [...attachments, meta];
					const db = getFirebaseDb();
					const p = payload(db);
					if (p)
						await updateCarnaticSong(db, songId, u.uid, {
							...p,
							attachments: [...attachments],
							updatedAt: Date.now()
						});
				}}
				onBatchComplete={async () => {
					song = await getCarnaticSong(getFirebaseDb(), songId);
				}}
			/>
			<ul class="mt-4 space-y-2">
				{#each attachments as a, i (a.url + String(i))}
					<li class="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm">
						<span class="truncate">{a.fileType}</span>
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
	</div>
{/if}
