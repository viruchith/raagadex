<script lang="ts">
	import { goto } from '$app/navigation';
	import { getFirebaseDb } from '$lib/firebase/client';
	import { getFirebasePublicConfig } from '$lib/firebase/env';
	import { firebaseUser } from '$lib/stores/auth';
	import { subscribeMyCarnaticSongs } from '$lib/services/carnaticSongs';
	import { subscribeMyFilmSongs } from '$lib/services/filmSongs';
	import type { CarnaticSong, FilmSong } from '$lib/models/schema';
	import Search from 'lucide-svelte/icons/search';
	import ChevronLeft from 'lucide-svelte/icons/chevron-left';
	import ChevronRight from 'lucide-svelte/icons/chevron-right';

	const PAGE_SIZE = 20;

	let carnatic = $state<Record<string, CarnaticSong>>({});
	let film = $state<Record<string, FilmSong>>({});
	let q = $state('');
	let kind = $state<'all' | 'carnatic' | 'film'>('all');
	let page = $state(1);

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
		return () => {
			u1();
			u2();
		};
	});

	type Row = { id: string; kind: 'carnatic' | 'film'; song: CarnaticSong | FilmSong };

	const merged = $derived.by((): Row[] => {
		const c = Object.entries(carnatic).map(([id, song]) => ({ id, kind: 'carnatic' as const, song }));
		const f = Object.entries(film).map(([id, song]) => ({ id, kind: 'film' as const, song }));
		return [...c, ...f];
	});

	const filtered = $derived.by(() => {
		const ql = q.trim().toLowerCase();
		const rows = merged.filter((row) => {
			if (kind !== 'all' && row.kind !== kind) return false;
			if (!ql) return true;
			const name = row.song.songName.toLowerCase();
			const tags = (row.song.tags ?? []).join(' ').toLowerCase();
			const notes = (row.song.notes ?? '').toLowerCase();
			return name.includes(ql) || tags.includes(ql) || notes.includes(ql);
		});
		rows.sort((a, b) => (b.song.updatedAt ?? 0) - (a.song.updatedAt ?? 0));
		return rows;
	});

	const total = $derived(filtered.length);
	const pageCount = $derived(Math.max(1, Math.ceil(total / PAGE_SIZE)));

	$effect(() => {
		q;
		kind;
		page = 1;
	});

	$effect(() => {
		if (page > pageCount) page = pageCount;
	});

	const pagedRows = $derived.by(() => {
		const start = (page - 1) * PAGE_SIZE;
		return filtered.slice(start, start + PAGE_SIZE);
	});

	const rangeLabel = $derived.by(() => {
		if (total === 0) return '0 songs';
		const start = (page - 1) * PAGE_SIZE + 1;
		const end = Math.min(page * PAGE_SIZE, total);
		return `${start}–${end} of ${total}`;
	});

	function rowHref(row: Row) {
		return row.kind === 'carnatic' ? `/carnatic-songs/${row.id}` : `/film-songs/${row.id}`;
	}

	function detailCell(row: Row): string {
		if (row.kind === 'film') {
			const s = row.song as FilmSong;
			const parts = [s.decade?.trim()].filter(Boolean);
			return parts.length ? parts.join(' · ') : '—';
		}
		const s = row.song as CarnaticSong;
		const tags = (s.tags ?? []).map((t) => t.trim()).filter(Boolean);
		if (tags.length) {
			const shown = tags.slice(0, 5);
			const extra = tags.length > 5 ? ` +${tags.length - 5}` : '';
			return `${shown.join(', ')}${extra}`;
		}
		const u = s.uniqueness?.trim();
		if (u) return u.length > 96 ? `${u.slice(0, 93)}…` : u;
		return '—';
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
				Carnatic
			</button>
			<button
				type="button"
				class="rounded-full border border-white/20 px-5 py-3 text-sm font-semibold text-primary transition hover:bg-white/5"
				onclick={() => goto('/film-songs/new')}
			>
				Film
			</button>
		</div>
	</header>

	<div class="glass-panel mb-8 rounded-2xl p-6">
		<div class="relative mb-4">
			<Search
				class="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-outline"
				aria-hidden="true"
			/>
			<input class="glass-input pl-12" placeholder="Search by title, tags, notes…" bind:value={q} />
		</div>
		<div>
			<p class="label-caps mb-2 pl-1">Kind</p>
			<select class="glass-input max-w-xs" bind:value={kind}>
				<option value="all">All</option>
				<option value="carnatic">Carnatic</option>
				<option value="film">Film</option>
			</select>
		</div>
	</div>

	{#if total === 0}
		<div class="glass-panel rounded-2xl px-6 py-16 text-center text-on-surface-variant">
			No songs match these filters.
		</div>
	{:else}
		<div class="glass-panel overflow-hidden rounded-2xl">
			<div class="overflow-x-auto">
				<table class="w-full min-w-[720px] border-collapse text-left text-sm">
					<thead>
						<tr class="border-b border-white/10 bg-black/20">
							<th scope="col" class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-primary/85">
								Title
							</th>
							<th scope="col" class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-primary/85">
								Type
							</th>
							<th scope="col" class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-primary/85">
								Details
							</th>
							<th
								scope="col"
								class="px-4 py-3 text-right text-xs font-semibold uppercase tracking-[0.08em] text-primary/85"
							>
								Updated
							</th>
						</tr>
					</thead>
					<tbody>
						{#each pagedRows as row (row.kind + row.id)}
							<tr class="border-b border-white/5 transition-colors hover:bg-white/[0.04]">
								<td class="max-w-[280px] px-4 py-3">
									<a
										href={rowHref(row)}
										class="font-display text-base font-medium text-on-surface hover:text-primary hover:underline"
									>
										{row.song.songName}
									</a>
								</td>
								<td class="whitespace-nowrap px-4 py-3">
									<span
										class="inline-block rounded-full bg-secondary-container/35 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-secondary"
									>
										{row.kind}
									</span>
								</td>
								<td class="max-w-md px-4 py-3 text-on-surface-variant">
									<span class="line-clamp-2 whitespace-normal">{detailCell(row)}</span>
								</td>
								<td class="whitespace-nowrap px-4 py-3 text-right text-on-surface-variant tabular-nums">
									{fmtUpdated(row.song.updatedAt)}
								</td>
							</tr>
						{/each}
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
