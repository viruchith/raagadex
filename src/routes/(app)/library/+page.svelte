<script lang="ts">
	import { goto } from '$app/navigation';
	import { getFirebaseDb } from '$lib/firebase/client';
	import { getFirebasePublicConfig } from '$lib/firebase/env';
	import { firebaseUser } from '$lib/stores/auth';
	import { subscribeMySongs } from '$lib/services/songs';
	import type { Song } from '$lib/models/schema';
	import Search from 'lucide-svelte/icons/search';

	let songs = $state<Record<string, Song>>({});
	let q = $state('');
	let genre = $state<'all' | 'carnatic' | 'film'>('all');
	let ragam = $state('');
	let composer = $state('');
	let decade = $state('');

	$effect(() => {
		const cfg = getFirebasePublicConfig();
		if (!cfg.isConfigured) return;
		const u = $firebaseUser;
		if (!u) return;
		const db = getFirebaseDb();
		return subscribeMySongs(db, u.uid, (s) => {
			songs = s;
		});
	});

	const filtered = $derived.by(() => {
		const ql = q.trim().toLowerCase();
		return Object.entries(songs).filter(([_, s]) => {
			if (genre !== 'all' && s.genre !== genre) return false;
			if (ragam.trim() && !(s.ragam ?? '').toLowerCase().includes(ragam.trim().toLowerCase())) return false;
			const comp = (s.composer ?? '') + (s.musicDirector ?? '');
			if (composer.trim() && !comp.toLowerCase().includes(composer.trim().toLowerCase())) return false;
			if (decade.trim() && !(s.decade ?? '').toLowerCase().includes(decade.trim().toLowerCase())) return false;
			if (!ql) return true;
			const hay = `${s.title} ${s.ragam ?? ''} ${s.composer ?? ''} ${s.movie ?? ''}`.toLowerCase();
			return hay.includes(ql);
		});
	});
</script>

<div class="mx-auto max-w-6xl">
	<header class="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
		<div>
			<p class="label-caps">Archive</p>
			<h1 class="font-display text-4xl text-primary">Song library</h1>
			<p class="mt-2 text-on-surface-variant">Filter by tradition, ragam, composer, decade.</p>
		</div>
		<button
			type="button"
			class="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-on-primary shadow-lg transition hover:bg-primary/90"
			onclick={() => goto('/songs/new')}
		>
			Add song
		</button>
	</header>

	<div class="glass-panel mb-8 rounded-2xl p-6">
		<div class="relative mb-4">
			<Search
				class="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-outline"
				aria-hidden="true"
			/>
			<input
				class="glass-input pl-12"
				placeholder="Search by ragam, title, movie…"
				bind:value={q}
			/>
		</div>
		<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
			<div>
				<p class="label-caps mb-2 pl-1">Genre</p>
				<select class="glass-input" bind:value={genre}>
					<option value="all">All</option>
					<option value="carnatic">Carnatic</option>
					<option value="film">Film</option>
				</select>
			</div>
			<div>
				<p class="label-caps mb-2 pl-1">Ragam</p>
				<input class="glass-input" placeholder="e.g. Kalyani" bind:value={ragam} />
			</div>
			<div>
				<p class="label-caps mb-2 pl-1">Composer / MD</p>
				<input class="glass-input" placeholder="Name" bind:value={composer} />
			</div>
			<div>
				<p class="label-caps mb-2 pl-1">Decade</p>
				<input class="glass-input" placeholder="e.g. 1990s" bind:value={decade} />
			</div>
		</div>
	</div>

	<div class="grid gap-4 md:grid-cols-2">
		{#each filtered as [id, s] (id)}
			<a href="/songs/{id}" class="glass-panel block rounded-2xl p-6 transition hover:border-primary/30">
				<div class="flex items-start justify-between gap-3">
					<div>
						<span
							class="inline-block rounded-full bg-secondary-container/30 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-secondary"
						>
							{s.genre}
						</span>
						<h2 class="font-display mt-3 text-2xl text-on-surface">{s.title}</h2>
						<p class="mt-2 text-sm text-on-surface-variant">
							{#if s.genre === 'carnatic'}
								{s.ragam ?? '—'} · {s.thaalam ?? '—'} · {s.composer ?? '—'}
							{:else}
								{s.movie ?? '—'} · {s.musicDirector ?? '—'} · {s.decade ?? '—'}
							{/if}
						</p>
					</div>
				</div>
			</a>
		{:else}
			<p class="col-span-full py-16 text-center text-on-surface-variant">No songs match these filters.</p>
		{/each}
	</div>
</div>
