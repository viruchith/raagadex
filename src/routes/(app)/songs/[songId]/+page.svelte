<script lang="ts">
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import { getFirebaseDb, getFirebaseStorage } from '$lib/firebase/client';
	import { firebaseUser } from '$lib/stores/auth';
	import { canEditSong } from '$lib/permissions/song';
	import type { Song } from '$lib/models/schema';
	import { doc, onSnapshot } from 'firebase/firestore';
	import { getDownloadURL, ref as sref } from 'firebase/storage';
	import Pencil from 'lucide-svelte/icons/pencil';
	import ExternalLink from 'lucide-svelte/icons/external-link';

	let song = $state<Song | null>(null);
	let audioUrl = $state<string | null>(null);
	let err = $state<string | null>(null);

	const songId = $derived($page.params.songId ?? '');

	$effect(() => {
		const id = songId;
		if (!id) return;
		const db = getFirebaseDb();
		const off = onSnapshot(
			doc(db, 'songs', id),
			async (snap) => {
				err = null;
				if (!snap.exists()) {
					song = null;
					return;
				}
				song = snap.data() as Song;
				const firstAudio = Object.values(song.media?.audio ?? {})[0];
				if (firstAudio?.storagePath && $firebaseUser?.uid === song.ownerId) {
					try {
						audioUrl = await getDownloadURL(sref(getFirebaseStorage(), firstAudio.storagePath));
					} catch {
						audioUrl = null;
					}
				} else {
					audioUrl = null;
				}
			},
			(e) => {
				err = e.message;
			}
		);
		return () => off();
	});
</script>

{#if err}
	<p class="rounded-xl border border-error/40 bg-error/10 p-4 text-sm text-error">{err}</p>
{:else if !song}
	<p class="py-24 text-center text-on-surface-variant">Loading…</p>
{:else}
	<div class="mx-auto max-w-5xl">
		<header class="mb-10 flex flex-wrap items-start justify-between gap-4">
			<div>
				<span
					class="inline-flex items-center rounded-full bg-secondary-container/40 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-secondary"
				>
					{song.genre}
				</span>
				<h1 class="font-display mt-4 text-4xl text-primary md:text-5xl">{song.title}</h1>
				<div class="mt-4 flex flex-wrap gap-3">
					{#if song.ragam}
						<span class="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-on-surface">
							<span class="text-xs uppercase text-outline">Ragam</span>
							<span class="ml-2 font-medium text-primary">{song.ragam}</span>
						</span>
					{/if}
					{#if song.thaalam}
						<span class="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-on-surface">
							<span class="text-xs uppercase text-outline">Thaalam</span>
							<span class="ml-2 font-medium text-primary">{song.thaalam}</span>
						</span>
					{/if}
					{#if song.composer}
						<span class="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-on-surface">
							<span class="text-xs uppercase text-outline">Composer</span>
							<span class="ml-2 font-medium text-primary">{song.composer}</span>
						</span>
					{/if}
					{#if song.movie}
						<span class="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-on-surface">
							<span class="text-xs uppercase text-outline">Movie</span>
							<span class="ml-2 font-medium text-primary">{song.movie}</span>
						</span>
					{/if}
				</div>
			</div>
			{#if canEditSong($firebaseUser?.uid, song)}
				<button
					type="button"
					class="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold text-primary transition hover:bg-white/5"
					onclick={() => goto(`/songs/${songId}/edit`)}
				>
					<Pencil class="h-4 w-4" aria-hidden="true" /> Edit
				</button>
			{/if}
		</header>

		<div class="grid gap-6 lg:grid-cols-12">
			<div class="glass-panel rounded-2xl p-6 lg:col-span-12">
				<h2 class="font-display text-xl text-primary">Media</h2>
				{#if audioUrl}
					<audio class="mt-4 w-full" controls src={audioUrl} preload="metadata">
						<track kind="captions" />
					</audio>
					<p class="mt-2 text-xs text-on-surface-variant">Owner-only studio files stay on your account. Students hear references you share in lists.</p>
				{:else}
					<p class="mt-4 text-sm text-on-surface-variant">No playable upload yet, or you are viewing as a guest without file access.</p>
				{/if}
				{#if Object.keys(song.media?.notation ?? {}).length}
					<ul class="mt-4 space-y-2 text-sm text-on-surface-variant">
						{#each Object.entries(song.media.notation) as [nid, n] (nid)}
							<li>Notation file: {n.fileName}</li>
						{/each}
					</ul>
				{/if}
			</div>

			<div class="glass-panel rounded-2xl p-6 lg:col-span-8">
				<h2 class="font-display text-xl text-primary">Notes</h2>
				<div class="prose prose-invert mt-4 max-w-none whitespace-pre-wrap text-on-surface-variant">
					{song.notes || 'No notes yet.'}
				</div>
				{#if song.uniqueness}
					<div class="mt-6 border-t border-white/10 pt-6">
						<p class="label-caps mb-2">Uniqueness</p>
						<p class="whitespace-pre-wrap text-on-surface-variant">{song.uniqueness}</p>
					</div>
				{/if}
			</div>

			<div class="glass-panel rounded-2xl p-6 lg:col-span-4">
				<h2 class="font-display text-xl text-primary">Ensemble</h2>
				<ul class="mt-4 space-y-3">
					{#each Object.entries(song.accompaniment ?? {}) as [aid, a] (aid)}
						<li class="rounded-xl border border-white/10 bg-black/20 p-3">
							<p class="text-xs uppercase text-outline">{a.role}</p>
							<p class="font-medium text-on-surface">{a.artistName}</p>
						</li>
					{:else}
						<li class="text-sm text-on-surface-variant">No accompaniment listed.</li>
					{/each}
				</ul>
			</div>

			<div class="glass-panel rounded-2xl p-6 lg:col-span-12">
				<h2 class="font-display text-xl text-primary">References</h2>
				<div class="mt-4 grid gap-3 md:grid-cols-2">
					{#each Object.entries(song.media?.references ?? {}) as [, r] (r.url)}
						<a
							href={r.url}
							target="_blank"
							rel="noopener noreferrer"
							class="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-primary transition hover:border-primary/40"
						>
							<span class="flex-1 truncate">{r.title || r.url}</span>
							<ExternalLink class="h-4 w-4 shrink-0" aria-hidden="true" />
						</a>
					{:else}
						<p class="text-sm text-on-surface-variant">No links yet.</p>
					{/each}
				</div>
			</div>
		</div>
	</div>
{/if}
