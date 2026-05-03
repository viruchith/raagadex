<script lang="ts">
	import type { CarnaticSong, FilmSong } from '$lib/models/schema';
	import ChevronsUpDown from 'lucide-svelte/icons/chevrons-up-down';

	let {
		kind,
		carnaticSongs,
		filmSongs,
		valueId = $bindable(''),
		label = 'Song',
		disabled = false,
		excludeSongIds = [] as string[]
	}: {
		kind: 'carnatic' | 'film';
		carnaticSongs: Record<string, CarnaticSong>;
		filmSongs: Record<string, FilmSong>;
		valueId?: string;
		label?: string;
		disabled?: boolean;
		excludeSongIds?: string[];
	} = $props();

	let q = $state('');
	let open = $state(false);

	const excludeSet = $derived(new Set(excludeSongIds));

	const filteredRows = $derived.by(() => {
		const map = kind === 'carnatic' ? carnaticSongs : filmSongs;
		const needle = q.trim().toLowerCase();
		const rows: { id: string; title: string; subtitle: string }[] = [];
		for (const [id, s] of Object.entries(map)) {
			if (excludeSet.has(id)) continue;
			const title = (s.songName ?? '').trim() || '(Untitled)';
			if (needle && !title.toLowerCase().includes(needle)) continue;
			const subtitle = kind === 'film' ? String((s as FilmSong).decade ?? '').trim() : '';
			rows.push({ id, title, subtitle });
		}
		rows.sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }));
		return rows;
	});

	let selectedLabel = $state('');

	$effect(() => {
		valueId;
		kind;
		carnaticSongs;
		filmSongs;
		if (!valueId) {
			selectedLabel = '';
			return;
		}
		const map = kind === 'carnatic' ? carnaticSongs : filmSongs;
		const s = map[valueId];
		if (!s) {
			selectedLabel = '';
			return;
		}
		selectedLabel =
			kind === 'film'
				? `${s.songName}${(s as FilmSong).decade ? ` · ${(s as FilmSong).decade}` : ''}`
				: s.songName;
	});

	function pick(id: string) {
		valueId = id;
		open = false;
		q = '';
	}

	function clear() {
		valueId = '';
		open = false;
		q = '';
	}
</script>

<div class="relative z-0 min-w-0 flex-1">
	<p class="label-caps mb-1 pl-1">{label}</p>
	<div class="relative flex gap-2">
		<button
			type="button"
			disabled={disabled}
			class="glass-input flex max-w-full flex-1 items-center justify-between gap-2 py-3 text-left disabled:opacity-50"
			aria-expanded={open}
			aria-haspopup="listbox"
			onclick={() => {
				open = !open;
			}}
		>
			<span class="truncate">{selectedLabel || 'Search your library…'}</span>
			<ChevronsUpDown class="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
		</button>
		{#if valueId}
			<button
				type="button"
				class="rounded-full border border-white/15 px-3 text-xs text-on-surface-variant hover:bg-white/5"
				onclick={clear}>Clear</button>
		{/if}
	</div>

	{#if open}
		<div
			class="absolute z-[200] mt-2 max-h-72 w-full min-w-[min(100%,20rem)] overflow-auto rounded-2xl border border-white/15 bg-surface-container-high py-2 shadow-xl"
			role="listbox"
		>
			<input
				class="glass-input mx-2 mb-2"
				placeholder="Type to filter…"
				bind:value={q}
			/>
			{#each filteredRows as row (row.id)}
				<button
					type="button"
					class="flex w-full flex-col px-4 py-2 text-left text-sm hover:bg-white/10"
					role="option"
					aria-selected={valueId === row.id}
					onclick={() => pick(row.id)}
				>
					<span class="text-on-surface">{row.title}</span>
					{#if row.subtitle}
						<span class="text-xs text-on-surface-variant">{row.subtitle}</span>
					{/if}
				</button>
			{:else}
				<p class="px-4 py-3 text-sm text-on-surface-variant">
					{Object.keys(kind === 'carnatic' ? carnaticSongs : filmSongs).length === 0
						? 'No songs in your library yet.'
						: 'No matching songs.'}
				</p>
			{/each}
		</div>
	{/if}
</div>
