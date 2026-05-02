<script lang="ts">
	import { goto } from '$app/navigation';
	import { getFirebaseDb } from '$lib/firebase/client';
	import { firebaseUser } from '$lib/stores/auth';
	import { createSong } from '$lib/services/songs';
	import type { SongGenre } from '$lib/models/schema';

	let genre = $state<SongGenre>('carnatic');
	let title = $state('');
	let ragam = $state('');
	let thaalam = $state('');
	let composer = $state('');
	let musicDirector = $state('');
	let movie = $state('');
	let decade = $state('');
	let uniqueness = $state('');
	let notes = $state('');
	let err = $state<string | null>(null);
	let busy = $state(false);

	async function save() {
		err = null;
		busy = true;
		try {
			const u = $firebaseUser;
			if (!u) throw new Error('Not signed in');
			const id = await createSong(getFirebaseDb(), u.uid, {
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
				accompaniment: {}
			});
			goto(`/songs/${id}/edit`);
		} catch (e) {
			err = e instanceof Error ? e.message : 'Could not save';
		} finally {
			busy = false;
		}
	}
</script>

<div class="mx-auto max-w-3xl pb-24">
	<header class="mb-10 flex items-center justify-between gap-4">
		<button type="button" class="text-sm text-primary hover:underline" onclick={() => history.back()}>Cancel</button>
		<h1 class="font-display text-center text-2xl text-primary">New entry</h1>
		<div class="w-14"></div>
	</header>

	<p class="mb-8 text-center text-on-surface-variant">
		Catalog a composition with precise metadata. You can attach recordings and scores after saving.
	</p>

	{#if err}
		<p class="mb-6 rounded-xl border border-error/40 bg-error/10 p-4 text-sm text-error">{err}</p>
	{/if}

	<section class="glass-panel mb-10 rounded-2xl p-6">
		<p class="label-caps mb-4">Archive category</p>
		<div class="grid gap-4 md:grid-cols-2">
			<label class="cursor-pointer">
				<input type="radio" bind:group={genre} value="carnatic" class="peer sr-only" />
				<div
					class="h-full rounded-2xl border border-white/10 bg-white/5 p-5 peer-checked:border-primary/60 peer-checked:bg-primary/10"
				>
					<p class="font-display text-xl text-primary">Carnatic</p>
					<p class="mt-2 text-sm text-on-surface-variant">Krithis, varnams, traditional repertoire.</p>
				</div>
			</label>
			<label class="cursor-pointer">
				<input type="radio" bind:group={genre} value="film" class="peer sr-only" />
				<div
					class="h-full rounded-2xl border border-white/10 bg-white/5 p-5 peer-checked:border-primary/60 peer-checked:bg-primary/10"
				>
					<p class="font-display text-xl text-on-surface">Film</p>
					<p class="mt-2 text-sm text-on-surface-variant">Playback, soundtracks, cinema.</p>
				</div>
			</label>
		</div>
	</section>

	<section class="glass-panel mb-10 rounded-2xl p-6">
		<p class="label-caps mb-4">Musical metadata</p>
		<div class="flex flex-col gap-4">
			<div>
				<p class="label-caps mb-2 pl-1">Title</p>
				<input class="glass-input" bind:value={title} placeholder="Composition title" />
			</div>
			{#if genre === 'carnatic'}
				<div>
					<p class="label-caps mb-2 pl-1">Composer</p>
					<input class="glass-input" bind:value={composer} placeholder="e.g. Tyagaraja" />
				</div>
				<div class="grid gap-4 md:grid-cols-2">
					<div>
						<p class="label-caps mb-2 pl-1">Ragam</p>
						<input class="glass-input" bind:value={ragam} />
					</div>
					<div>
						<p class="label-caps mb-2 pl-1">Thaalam</p>
						<input class="glass-input" bind:value={thaalam} />
					</div>
				</div>
			{:else}
				<div class="grid gap-4 md:grid-cols-2">
					<div>
						<p class="label-caps mb-2 pl-1">Movie</p>
						<input class="glass-input" bind:value={movie} />
					</div>
					<div>
						<p class="label-caps mb-2 pl-1">Music director</p>
						<input class="glass-input" bind:value={musicDirector} />
					</div>
				</div>
				<div>
					<p class="label-caps mb-2 pl-1">Decade</p>
					<input class="glass-input" bind:value={decade} placeholder="e.g. 1980s" />
				</div>
			{/if}
			<div>
				<p class="label-caps mb-2 pl-1">Uniqueness / notes</p>
				<textarea
					class="glass-input min-h-[120px] rounded-2xl"
					bind:value={uniqueness}
					placeholder="What makes this version unique?"
				></textarea>
			</div>
			<div>
				<p class="label-caps mb-2 pl-1">Scholarly notes</p>
				<textarea class="glass-input min-h-[140px] rounded-2xl" bind:value={notes}></textarea>
			</div>
		</div>
	</section>

	<div class="flex justify-end">
		<button
			type="button"
			class="rounded-full bg-primary px-8 py-4 text-sm font-semibold text-on-primary shadow-lg transition hover:bg-primary/90 disabled:opacity-50"
			disabled={busy}
			onclick={save}
		>
			Save composition
		</button>
	</div>
</div>
