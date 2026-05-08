<script lang="ts">
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import { getFirebaseDb } from '$lib/firebase/client';
	import { firebaseUser } from '$lib/stores/auth';
	import { canEditFilmSong } from '$lib/permissions/song';
	import type { FilmSong } from '$lib/models/schema';
	import { doc, onSnapshot } from 'firebase/firestore';
	import { COL } from '$lib/firestore/collections';
	import { deleteFilmSong } from '$lib/services/filmSongs';
	import { resolveLookupLabel } from '$lib/services/lookups';
	import Pencil from 'lucide-svelte/icons/pencil';
	import Trash2 from 'lucide-svelte/icons/trash-2';
	import ExternalLink from 'lucide-svelte/icons/external-link';
	import FileText from 'lucide-svelte/icons/file-text';

	const songId = $derived($page.params.songId ?? '');

	let song = $state<FilmSong | null>(null);
	let err = $state<string | null>(null);
	let lookupErr = $state<string | null>(null);
	let labelsBusy = $state(false);
	let labels = $state({
		movie: null as string | null,
		ragam: null as string | null,
		thaalam: null as string | null,
		musicDirector: null as string | null
	});
	let deleteBusy = $state(false);

	function fmtTs(ms: number | undefined): string {
		if (ms == null || !Number.isFinite(ms)) return '—';
		return new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
	}

	$effect(() => {
		const id = songId;
		if (!id) return;
		const db = getFirebaseDb();
		const off = onSnapshot(
			doc(db, 'filmSongs', id),
			(snap) => {
				err = null;
				song = snap.exists() ? (snap.data() as FilmSong) : null;
			},
			(e) => {
				err = e.message;
			}
		);
		return () => off();
	});

	$effect(() => {
		const s = song;
		if (!s) return;
		let cancelled = false;
		const db = getFirebaseDb();
		labelsBusy = true;
		lookupErr = null;
		(async () => {
			try {
				const [movie, ragam, thaalam, musicDirector] = await Promise.all([
					resolveLookupLabel(db, COL.movies, s.movieRef),
					resolveLookupLabel(db, COL.ragams, s.ragamRef),
					resolveLookupLabel(db, COL.thaalams, s.thaalamRef),
					resolveLookupLabel(db, COL.musicDirectors, s.musicDirectorRef)
				]);
				if (cancelled) return;
				labels = { movie, ragam, thaalam, musicDirector };
			} catch (e) {
				if (!cancelled) lookupErr = e instanceof Error ? e.message : 'Lookup failed';
			} finally {
				if (!cancelled) labelsBusy = false;
			}
		})();
		return () => {
			cancelled = true;
		};
	});

	async function removeSong() {
		const s = song;
		const uid = $firebaseUser?.uid;
		if (!s || !uid || !songId) return;
		if (!confirm(`Delete “${s.songName}” permanently? This cannot be undone.`)) return;
		deleteBusy = true;
		err = null;
		try {
			await deleteFilmSong(getFirebaseDb(), songId, uid);
			await goto('/library');
		} catch (e) {
			err = e instanceof Error ? e.message : 'Delete failed';
		} finally {
			deleteBusy = false;
		}
	}

	function attrRow(label: string, value: string | null, pending: boolean) {
		const display = pending ? '…' : value?.trim() ? value : '—';
		return { label, display };
	}
</script>

{#if err}
	<p class="rounded-xl border border-error/40 bg-error/10 p-4 text-sm text-error">{err}</p>
{:else if !song}
	<p class="py-24 text-center text-on-surface-variant">Loading…</p>
{:else}
	<div class="mx-auto max-w-5xl">
		<header class="mb-10 flex flex-wrap items-start justify-between gap-4">
			<div>
				<span class="inline-flex rounded-full bg-secondary-container/40 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-secondary">
					Film
				</span>
				<h1 class="font-display mt-4 text-4xl text-primary md:text-5xl">{song.songName}</h1>
				<p class="mt-3 text-sm text-on-surface-variant">
					Decade: {song.decade || '—'} · Created {fmtTs(song.createdAt)} · Updated {fmtTs(song.updatedAt)}
				</p>
			</div>
			{#if canEditFilmSong($firebaseUser?.uid, song)}
				<div class="flex flex-wrap gap-2">
					<button
						type="button"
						class="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold text-primary transition hover:bg-white/5"
						onclick={() => goto(`/film-songs/${songId}/edit`)}
					>
						<Pencil class="h-4 w-4" aria-hidden="true" /> Edit
					</button>
					<button
						type="button"
						disabled={deleteBusy}
						class="inline-flex items-center gap-2 rounded-full border border-error/40 px-5 py-2.5 text-sm font-semibold text-error transition hover:bg-error/10 disabled:opacity-50"
						onclick={removeSong}
					>
						<Trash2 class="h-4 w-4" aria-hidden="true" /> {deleteBusy ? 'Deleting…' : 'Delete'}
					</button>
				</div>
			{/if}
		</header>

		{#if lookupErr}
			<p class="mb-6 rounded-xl border border-outline/40 bg-surface-container-high/80 p-3 text-sm text-on-surface-variant">
				{lookupErr}
			</p>
		{/if}

		<div class="glass-panel mb-6 rounded-2xl p-6">
			<h2 class="font-display text-xl text-primary">Attributes</h2>
			<dl class="mt-4 grid gap-4 sm:grid-cols-2">
				{#each [
					attrRow('Movie', labels.movie, labelsBusy),
					attrRow('Music director', labels.musicDirector, labelsBusy),
					attrRow('Ragam', labels.ragam, labelsBusy),
					attrRow('Thaalam', labels.thaalam, labelsBusy)
				] as row (row.label)}
					<div>
						<dt class="label-caps mb-1">{row.label}</dt>
						<dd class="text-on-surface">{row.display}</dd>
					</div>
				{/each}
			</dl>
		</div>

		<div class="glass-panel mb-6 rounded-2xl p-6">
			<h2 class="font-display text-xl text-primary">Recordings</h2>
			{#if song.mp3Files?.length}
				<ul class="mt-4 space-y-6">
					{#each song.mp3Files as m, i (m.url + String(i))}
						<li>
							<p class="font-medium text-on-surface">{m.title}</p>
							{#if m.desc?.trim()}
								<p class="text-sm text-on-surface-variant">{m.desc}</p>
							{/if}
							<audio class="mt-2 w-full" controls preload="metadata" src={m.url}></audio>
						</li>
					{/each}
				</ul>
			{:else}
				<p class="mt-4 text-sm text-on-surface-variant">No audio files.</p>
			{/if}
		</div>

		<div class="glass-panel mb-6 rounded-2xl p-6">
			<h2 class="font-display text-xl text-primary">Attachments</h2>
			{#if song.attachments?.length}
				<ul class="mt-4 space-y-3">
					{#each song.attachments as a, i (a.url + String(i))}
						<li>
							<a
								href={a.url}
								target="_blank"
								rel="noopener noreferrer"
								class="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-primary transition hover:border-primary/40"
							>
								<FileText class="h-5 w-5 shrink-0 opacity-80" aria-hidden="true" />
								<span class="min-w-0 flex-1 truncate">{a.type || 'File'}</span>
								<span class="shrink-0 text-xs text-on-surface-variant">Open</span>
							</a>
						</li>
					{/each}
				</ul>
			{:else}
				<p class="mt-4 text-sm text-on-surface-variant">No attachments.</p>
			{/if}
		</div>

		<div class="glass-panel mb-6 rounded-2xl p-6">
			<h2 class="font-display text-xl text-primary">Reference links</h2>
			{#if song.refLinks?.length}
				<ul class="mt-4 grid gap-3 md:grid-cols-2">
					{#each song.refLinks as url (url)}
						<li>
							<a
								href={url}
								target="_blank"
								rel="noopener noreferrer"
								class="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-primary transition hover:border-primary/40"
							>
								<span class="flex-1 truncate">{url}</span>
								<ExternalLink class="h-4 w-4 shrink-0" aria-hidden="true" />
							</a>
						</li>
					{/each}
				</ul>
			{:else}
				<p class="mt-4 text-sm text-on-surface-variant">No reference links.</p>
			{/if}
		</div>

		<div class="glass-panel mb-6 rounded-2xl p-6">
			<h2 class="font-display text-xl text-primary">Accompaniment</h2>
			{#if song.accompaniments?.length}
				<ul class="mt-4 space-y-3">
					{#each song.accompaniments as a, i (i)}
						<li class="rounded-xl border border-white/10 bg-black/20 p-4">
							<p class="text-xs uppercase text-outline">{a.instrument || 'Instrument'}</p>
							{#if a.notesFileUrl}
								<a
									href={a.notesFileUrl}
									class="mt-2 inline-block text-sm text-secondary hover:underline"
									target="_blank"
									rel="noreferrer">Open notes file</a
								>
							{:else}
								<p class="mt-2 text-sm text-on-surface-variant">No notes file.</p>
							{/if}
						</li>
					{/each}
				</ul>
			{:else}
				<p class="mt-4 text-sm text-on-surface-variant">No accompaniment entries.</p>
			{/if}
		</div>

		<div class="glass-panel mb-6 rounded-2xl p-6">
			<h2 class="font-display text-xl text-primary">Notes & details</h2>
			<div class="mt-4 space-y-6">
				<div>
					<p class="label-caps mb-2">Uniqueness</p>
					<p class="whitespace-pre-wrap text-on-surface-variant">
						{song.uniqueness?.trim() ? song.uniqueness : '—'}
					</p>
				</div>
				<div class="border-t border-white/10 pt-6">
					<p class="label-caps mb-2">Notes</p>
					<p class="whitespace-pre-wrap text-on-surface-variant">
						{song.notes?.trim() ? song.notes : '—'}
					</p>
				</div>
			</div>
		</div>

		<div class="glass-panel rounded-2xl p-6">
			<p class="label-caps mb-3">Tags</p>
			{#if song.tags?.length}
				<div class="flex flex-wrap gap-2">
					{#each song.tags as t (t)}
						<span class="rounded-full bg-white/10 px-3 py-1 text-sm">{t}</span>
					{/each}
				</div>
			{:else}
				<p class="text-sm text-on-surface-variant">No tags.</p>
			{/if}
		</div>
	</div>
{/if}
