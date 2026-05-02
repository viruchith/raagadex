<script lang="ts">
	import { goto } from '$app/navigation';
	import { getFirebaseDb } from '$lib/firebase/client';
	import { firebaseUser } from '$lib/stores/auth';
	import {
		subscribePublicListIndex,
		subscribeSharedListIndex,
		getSongList
	} from '$lib/services/songLists';
	import ArrowRight from 'lucide-svelte/icons/arrow-right';

	let publicIds = $state<string[]>([]);
	let sharedIds = $state<string[]>([]);
	let titles = $state<Record<string, string>>({});

	$effect(() => {
		const db = getFirebaseDb();
		const u = $firebaseUser;
		const u1 = subscribePublicListIndex(db, (ids) => (publicIds = ids));
		const u2 = u ? subscribeSharedListIndex(db, u.uid, (ids) => (sharedIds = ids)) : () => {};
		return () => {
			u1();
			u2();
		};
	});

	$effect(() => {
		const db = getFirebaseDb();
		const all = [...new Set([...publicIds, ...sharedIds])];
		let cancelled = false;
		(async () => {
			const next: Record<string, string> = {};
			for (const id of all) {
				const sl = await getSongList(db, id);
				if (cancelled) return;
				if (sl) next[id] = sl.title ?? id;
			}
			if (!cancelled) titles = next;
		})();
		return () => {
			cancelled = true;
		};
	});
</script>

<div class="mx-auto max-w-3xl">
	<p class="label-caps">Read-only</p>
	<h1 class="font-display mb-2 text-4xl text-primary">Student portal</h1>
	<p class="mb-8 text-on-surface-variant">Lists shared with you and curated public lists.</p>

	<section class="mb-10">
		<h2 class="font-display text-2xl text-primary">Shared with you</h2>
		<ul class="mt-4 space-y-3">
			{#each sharedIds as id (id)}
				<li>
					<a
						href="/lists/{id}"
						class="glass-panel flex items-center justify-between rounded-2xl px-5 py-4 transition hover:border-primary/30"
					>
						<span class="font-medium text-on-surface">{titles[id] ?? id}</span>
						<ArrowRight class="h-5 w-5 text-outline" aria-hidden="true" />
					</a>
				</li>
			{:else}
				<li class="text-sm text-on-surface-variant">No shared lists yet.</li>
			{/each}
		</ul>
	</section>

	<section>
		<h2 class="font-display text-2xl text-primary">Public lists</h2>
		<ul class="mt-4 space-y-3">
			{#each publicIds as id (id)}
				<li>
					<button
						type="button"
						class="glass-panel flex w-full items-center justify-between rounded-2xl px-5 py-4 text-left transition hover:border-primary/30"
						onclick={() => goto(`/share/${id}`)}
					>
						<span class="font-medium text-on-surface">{titles[id] ?? id}</span>
						<ArrowRight class="h-5 w-5 text-outline" aria-hidden="true" />
					</button>
				</li>
			{:else}
				<li class="text-sm text-on-surface-variant">No public lists indexed.</li>
			{/each}
		</ul>
	</section>
</div>
