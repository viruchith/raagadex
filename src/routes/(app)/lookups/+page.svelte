<script lang="ts">
	import { LOOKUP_COLLECTIONS, LOOKUP_LABELS } from '$lib/firestore/lookupKinds';
	import ChevronRight from 'lucide-svelte/icons/chevron-right';
</script>

<div class="mx-auto max-w-4xl">
	<p class="label-caps">Reference data</p>
	<h1 class="font-display text-4xl text-primary">Lookups</h1>
	<p class="mt-2 text-on-surface-variant">
		Maintain ragams, composers, movies, and other entities used in searchable dropdowns on song forms.
	</p>

	<ul class="mt-10 grid gap-3 sm:grid-cols-2">
		{#each LOOKUP_COLLECTIONS as kind (kind)}
			<li>
				<a
					href="/lookups/{kind}"
					class="glass-panel flex items-center justify-between rounded-2xl px-5 py-4 transition hover:border-primary/30"
				>
					<span class="font-medium text-on-surface">{LOOKUP_LABELS[kind]}</span>
					<ChevronRight class="h-5 w-5 text-outline" aria-hidden="true" />
				</a>
			</li>
		{/each}
	</ul>
</div>
