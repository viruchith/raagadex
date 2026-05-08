<script lang="ts">
	import { goto } from '$app/navigation';
	import { getFirebaseDb } from '$lib/firebase/client';
	import { getFirebasePublicConfig } from '$lib/firebase/env';
	import { firebaseUser } from '$lib/stores/auth';
	import { subscribeMyCarnaticSongs } from '$lib/services/carnaticSongs';
	import { subscribeMyFilmSongs } from '$lib/services/filmSongs';
	import { subscribeLookupDocs } from '$lib/services/lookups';
	import type { CarnaticSong, FilmSong } from '$lib/models/schema';
	import Search from 'lucide-svelte/icons/search';
	import ChevronLeft from 'lucide-svelte/icons/chevron-left';
	import ChevronRight from 'lucide-svelte/icons/chevron-right';

	const PAGE_SIZE = 20;

	let carnatic = $state<Record<string, CarnaticSong>>({});
	let film = $state<Record<string, FilmSong>>({});
	let q = $state('');
	let tab = $state<'carnatic' | 'film'>('carnatic');
	let page = $state(1);
	let ragamLabels = $state<Record<string, string>>({});
	let composerLabels = $state<Record<string, string>>({});
	let movieMetaById = $state<Record<string, { title: string; musicDirectorId: string | null; actorIds: string[] }>>({});
	let musicDirectorLabels = $state<Record<string, string>>({});
	let actorLabels = $state<Record<string, string>>({});

	$effect(() => {
		const cfg = getFirebasePublicConfig();
		if (!cfg.isConfigured) return;
		const u = $firebaseUser;
		if (!u) return;
		const db = getFirebaseDb();
		const u1 = subscribeMyCarnaticSongs(db, u.uid, (s) => {
			carnatic = s;
		});
		const u2 = subscribeMyFilmSongs(db, u.uid, (s) => {
			film = s;
		});
		const u3 = subscribeLookupDocs(db, 'ragams', u.uid, (rows) => {
			ragamLabels = Object.fromEntries(rows.map((row) => [row.id, (row.data as { name?: string }).name ?? '—']));
		});
		const u4 = subscribeLookupDocs(db, 'composers', u.uid, (rows) => {
			composerLabels = Object.fromEntries(rows.map((row) => [row.id, (row.data as { name?: string }).name ?? '—']));
		});
		const u5 = subscribeLookupDocs(db, 'movies', u.uid, (rows) => {
			movieMetaById = Object.fromEntries(
				rows.map((row) => {
					const data = row.data as {
						title?: string;
						musicDirectorRef?: { id?: string } | null;
						actorRefs?: Array<{ id?: string }>;
					};
					return [
						row.id,
						{
							title: data.title ?? '—',
							musicDirectorId: data.musicDirectorRef?.id ?? null,
							actorIds: (data.actorRefs ?? []).map((ref) => ref.id ?? '').filter(Boolean)
						}
					];
				})
			);
		});
		const u6 = subscribeLookupDocs(db, 'musicDirectors', u.uid, (rows) => {
			musicDirectorLabels = Object.fromEntries(rows.map((row) => [row.id, (row.data as { name?: string }).name ?? '—']));
		});
		const u7 = subscribeLookupDocs(db, 'actors', u.uid, (rows) => {
			actorLabels = Object.fromEntries(rows.map((row) => [row.id, (row.data as { name?: string }).name ?? '—']));
		});
		return () => {
			u1();
			u2();
			u3();
			u4();
			u5();
			u6();
			u7();
		};
	});

	function refId(ref: unknown): string | null {
		if (ref && typeof ref === 'object' && 'id' in ref && typeof (ref as { id?: string }).id === 'string') {
			return (ref as { id: string }).id;
		}
		return null;
	}

	type CarnaticRow = { id: string; song: CarnaticSong; ragam: string; composer: string };
	type FilmRow = { id: string; song: FilmSong; movie: string; musicDirector: string; actor: string };

	const filteredCarnatic = $derived.by(() => {
		const ql = q.trim().toLowerCase();
		const rows: CarnaticRow[] = Object.entries(carnatic).map(([id, song]) => {
			const ragam = ragamLabels[refId(song.ragamRef) ?? ''] ?? '—';
			const composer = composerLabels[refId(song.composerRef) ?? ''] ?? '—';
			return { id, song, ragam, composer };
		});
		const filtered = rows.filter((row) => {
			if (!ql) return true;
			return [row.song.songName, row.ragam, row.composer, row.song.notes ?? '', ...(row.song.tags ?? [])]
				.join(' ')
				.toLowerCase()
				.includes(ql);
		});
		filtered.sort((a, b) => (b.song.updatedAt ?? 0) - (a.song.updatedAt ?? 0));
		return filtered;
	});

	const filteredFilm = $derived.by(() => {
		const ql = q.trim().toLowerCase();
		const rows: FilmRow[] = Object.entries(film).map(([id, song]) => {
			const movieId = refId(song.movieRef);
			const movieMeta = movieId ? movieMetaById[movieId] : undefined;
			const movie = movieMeta?.title ?? '—';
			const directMd = musicDirectorLabels[refId(song.musicDirectorRef) ?? ''];
			const fallbackMd = movieMeta?.musicDirectorId ? musicDirectorLabels[movieMeta.musicDirectorId] : undefined;
			const musicDirector = directMd ?? fallbackMd ?? '—';
			const actor = movieMeta?.actorIds.length
				? movieMeta.actorIds
						.map((actorId) => actorLabels[actorId] ?? '—')
						.filter((name) => name !== '—')
						.join(', ') || '—'
				: '—';
			return { id, song, movie, musicDirector, actor };
		});
		const filtered = rows.filter((row) => {
			if (!ql) return true;
			return [row.song.songName, row.movie, row.musicDirector, row.actor, row.song.notes ?? '', ...(row.song.tags ?? [])]
				.join(' ')
				.toLowerCase()
				.includes(ql);
		});
		filtered.sort((a, b) => (b.song.updatedAt ?? 0) - (a.song.updatedAt ?? 0));
		return filtered;
	});

	const total = $derived(tab === 'carnatic' ? filteredCarnatic.length : filteredFilm.length);
	const pageCount = $derived(Math.max(1, Math.ceil(total / PAGE_SIZE)));

	$effect(() => {
		q;
		tab;
		page = 1;
	});

	$effect(() => {
		if (page > pageCount) page = pageCount;
	});

	const pagedCarnaticRows = $derived.by(() => {
		const start = (page - 1) * PAGE_SIZE;
		return filteredCarnatic.slice(start, start + PAGE_SIZE);
	});

	const pagedFilmRows = $derived.by(() => {
		const start = (page - 1) * PAGE_SIZE;
		return filteredFilm.slice(start, start + PAGE_SIZE);
	});

	const rangeLabel = $derived.by(() => {
		if (total === 0) return '0 songs';
		const start = (page - 1) * PAGE_SIZE + 1;
		const end = Math.min(page * PAGE_SIZE, total);
		return `${start}–${end} of ${total}`;
	});

	function rowHref(rowId: string) {
		return tab === 'carnatic' ? `/carnatic-songs/${rowId}` : `/film-songs/${rowId}`;
	}

	function fmtUpdated(ms: number | undefined) {
		if (ms == null || !Number.isFinite(ms)) return '—';
		return new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
	}
</script>

<div class="mx-auto max-w-6xl">
	<header class="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
		<div>
			<p class="label-caps">Archive</p>
			<h1 class="font-display text-4xl text-primary">Song library</h1>
			<p class="mt-2 text-on-surface-variant">Carnatic and film songs with shared lookups and lists.</p>
		</div>
		<div class="flex flex-wrap gap-2">
			<button
				type="button"
				class="rounded-full bg-primary px-5 py-3 text-sm font-semibold text-on-primary shadow-lg transition hover:bg-primary/90"
				onclick={() => goto('/carnatic-songs/new')}
			>
				Add carnatic song
			</button>
			<button
				type="button"
				class="rounded-full border border-white/20 px-5 py-3 text-sm font-semibold text-primary transition hover:bg-white/5"
				onclick={() => goto('/film-songs/new')}
			>
				Add film song
			</button>
		</div>
	</header>

	<div class="glass-panel mb-8 rounded-2xl p-6">
		<div class="relative mb-5">
			<Search
				class="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-outline"
				aria-hidden="true"
			/>
			<input class="glass-input pl-12" placeholder="Search by title, notes, tags, or lookup fields…" bind:value={q} />
		</div>
		<div class="inline-flex rounded-full border border-white/15 bg-black/20 p-1">
			<button
				type="button"
				class="rounded-full px-4 py-2 text-sm font-semibold {tab === 'carnatic'
					? 'bg-primary text-on-primary'
					: 'text-on-surface-variant hover:bg-white/10'}"
				onclick={() => (tab = 'carnatic')}
			>
				Carnatic
			</button>
			<button
				type="button"
				class="rounded-full px-4 py-2 text-sm font-semibold {tab === 'film'
					? 'bg-primary text-on-primary'
					: 'text-on-surface-variant hover:bg-white/10'}"
				onclick={() => (tab = 'film')}
			>
				Film
			</button>
		</div>
	</div>

	{#if total === 0}
		<div class="glass-panel rounded-2xl px-6 py-16 text-center text-on-surface-variant">
			No songs match this view.
		</div>
	{:else}
		<div class="glass-panel overflow-hidden rounded-2xl">
			<div class="overflow-x-auto">
				<table class="w-full min-w-[720px] border-collapse text-left text-sm">
					<thead>
						<tr class="border-b border-white/10 bg-black/20">
							<th scope="col" class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-primary/85">
								Song title
							</th>
							{#if tab === 'carnatic'}
								<th scope="col" class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-primary/85">
									Raagam
								</th>
								<th scope="col" class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-primary/85">
									Composer
								</th>
							{:else}
								<th scope="col" class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-primary/85">
									Movie
								</th>
								<th scope="col" class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-primary/85">
									Music director
								</th>
								<th scope="col" class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-primary/85">
									Actor
								</th>
							{/if}
							<th
								scope="col"
								class="px-4 py-3 text-right text-xs font-semibold uppercase tracking-[0.08em] text-primary/85"
							>
								Updated
							</th>
						</tr>
					</thead>
					<tbody>
						{#if tab === 'carnatic'}
							{#each pagedCarnaticRows as row (row.id)}
								<tr class="border-b border-white/5 transition-colors hover:bg-white/[0.04]">
									<td class="max-w-[280px] px-4 py-3">
										<a
											href={rowHref(row.id)}
											class="font-display text-base font-medium text-on-surface hover:text-primary hover:underline"
										>
											{row.song.songName}
										</a>
									</td>
									<td class="px-4 py-3 text-on-surface-variant">{row.ragam}</td>
									<td class="px-4 py-3 text-on-surface-variant">{row.composer}</td>
									<td class="whitespace-nowrap px-4 py-3 text-right text-on-surface-variant tabular-nums">
										{fmtUpdated(row.song.updatedAt)}
									</td>
								</tr>
							{/each}
						{:else}
							{#each pagedFilmRows as row (row.id)}
								<tr class="border-b border-white/5 transition-colors hover:bg-white/[0.04]">
									<td class="max-w-[280px] px-4 py-3">
										<a
											href={rowHref(row.id)}
											class="font-display text-base font-medium text-on-surface hover:text-primary hover:underline"
										>
											{row.song.songName}
										</a>
									</td>
									<td class="px-4 py-3 text-on-surface-variant">{row.movie}</td>
									<td class="px-4 py-3 text-on-surface-variant">{row.musicDirector}</td>
									<td class="px-4 py-3 text-on-surface-variant">{row.actor}</td>
									<td class="whitespace-nowrap px-4 py-3 text-right text-on-surface-variant tabular-nums">
										{fmtUpdated(row.song.updatedAt)}
									</td>
								</tr>
							{/each}
						{/if}
					</tbody>
				</table>
			</div>
		</div>

		<div class="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
			<p class="text-sm text-on-surface-variant">
				Showing <span class="tabular-nums text-on-surface">{rangeLabel}</span>
				<span class="text-outline"> · </span>
				{PAGE_SIZE} per page
			</p>
			<div class="flex flex-wrap items-center gap-2">
				<button
					type="button"
					class="inline-flex items-center gap-1 rounded-full border border-white/15 px-4 py-2 text-sm font-semibold text-on-surface transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
					disabled={page <= 1}
					onclick={() => (page = Math.max(1, page - 1))}
				>
					<ChevronLeft class="h-4 w-4" aria-hidden="true" /> Previous
				</button>
				<span class="px-2 text-sm text-on-surface-variant tabular-nums">
					Page {page} / {pageCount}
				</span>
				<button
					type="button"
					class="inline-flex items-center gap-1 rounded-full border border-white/15 px-4 py-2 text-sm font-semibold text-on-surface transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
					disabled={page >= pageCount}
					onclick={() => (page = Math.min(pageCount, page + 1))}
				>
					Next <ChevronRight class="h-4 w-4" aria-hidden="true" />
				</button>
			</div>
		</div>
	{/if}
</div>
