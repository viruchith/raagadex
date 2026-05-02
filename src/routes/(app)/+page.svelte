<script lang="ts">
	import { goto } from '$app/navigation';
	import { getFirebaseDb } from '$lib/firebase/client';
	import { getFirebasePublicConfig } from '$lib/firebase/env';
	import { firebaseUser } from '$lib/stores/auth';
	import { subscribeMySongs } from '$lib/services/songs';
	import { subscribeMySongLists } from '$lib/services/songLists';
	import type { Song } from '$lib/models/schema';
	import type { SongList } from '$lib/models/schema';
	import ArrowRight from 'lucide-svelte/icons/arrow-right';

	let songs = $state<Record<string, Song>>({});
	let lists = $state<Record<string, SongList>>({});

	$effect(() => {
		const cfg = getFirebasePublicConfig();
		if (!cfg.isConfigured) return;
		const u = $firebaseUser;
		if (!u) return;
		const db = getFirebaseDb();
		const u1 = subscribeMySongs(db, u.uid, (s) => {
			songs = s;
		});
		const u2 = subscribeMySongLists(db, u.uid, (l) => {
			lists = l;
		});
		return () => {
			u1();
			u2();
		};
	});

	const songCount = $derived(Object.keys(songs).length);
	const listCount = $derived(Object.keys(lists).length);
	const recent = $derived(
		Object.entries(songs)
			.sort((a, b) => (b[1].updatedAt ?? 0) - (a[1].updatedAt ?? 0))
			.slice(0, 5)
	);
</script>

<div class="mx-auto max-w-5xl">
	<header class="mb-10 text-center lg:text-left">
		<p class="label-caps mb-3">Vidwan dashboard</p>
		<h1 class="font-display text-4xl font-light text-primary sm:text-5xl">Your living archive</h1>
		<p class="mt-4 max-w-2xl text-on-surface-variant">
			Curate krithis, film melodies, recordings, and lists for concerts, teaching, and lifelong study.
		</p>
	</header>

	<div class="grid gap-6 md:grid-cols-2">
		<button
			type="button"
			class="glass-panel group flex flex-col rounded-2xl p-8 text-left transition hover:border-primary/40"
			onclick={() => goto('/library')}
		>
			<p class="label-caps">Library</p>
			<p class="font-display mt-2 text-4xl text-on-surface">{songCount}</p>
			<p class="mt-1 text-sm text-on-surface-variant">Songs indexed</p>
			<span
				class="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary group-hover:gap-3"
			>
				Open library <ArrowRight class="h-4 w-4" aria-hidden="true" />
			</span>
		</button>
		<button
			type="button"
			class="glass-panel group flex flex-col rounded-2xl p-8 text-left transition hover:border-primary/40"
			onclick={() => goto('/lists')}
		>
			<p class="label-caps">Song lists</p>
			<p class="font-display mt-2 text-4xl text-on-surface">{listCount}</p>
			<p class="mt-1 text-sm text-on-surface-variant">Sets & playlists</p>
			<span
				class="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary group-hover:gap-3"
			>
				Manage lists <ArrowRight class="h-4 w-4" aria-hidden="true" />
			</span>
		</button>
	</div>

	<section class="mt-12">
		<div class="mb-4 flex items-center justify-between">
			<h2 class="font-display text-2xl text-primary">Recently touched</h2>
			<a href="/library" class="text-sm font-semibold text-secondary hover:underline">View all</a>
		</div>
		<div class="glass-panel divide-y divide-white/10 rounded-2xl">
			{#if recent.length === 0}
				<p class="p-8 text-center text-on-surface-variant">No songs yet. Add your first composition.</p>
			{:else}
				{#each recent as [id, s] (id)}
					<a
						href="/songs/{id}"
						class="flex items-center justify-between gap-4 px-6 py-4 transition hover:bg-white/5"
					>
						<div>
							<p class="font-display text-lg text-on-surface">{s.title}</p>
							<p class="text-sm text-on-surface-variant">
								{s.genre === 'carnatic' ? 'Carnatic' : 'Film'}
								{#if s.ragam}
									· {s.ragam}{/if}
							</p>
						</div>
						<ArrowRight class="h-5 w-5 shrink-0 text-outline" aria-hidden="true" />
					</a>
				{/each}
			{/if}
		</div>
	</section>
</div>
