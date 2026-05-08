<script lang="ts">
	import { goto } from '$app/navigation';
	import { getFirebaseDb } from '$lib/firebase/client';
	import { firebaseUser } from '$lib/stores/auth';
	import { subscribeLookupDocs, deleteLookupDoc, lookupDisplayLabel } from '$lib/services/lookups';
	import { LOOKUP_LABELS } from '$lib/firestore/lookupKinds';
	import type { PageData } from './$types';
	import Plus from 'lucide-svelte/icons/plus';
	import Pencil from 'lucide-svelte/icons/pencil';
	import Trash2 from 'lucide-svelte/icons/trash-2';

	let { data }: { data: PageData } = $props();

	let rows = $state<Array<{ id: string; data: import('$lib/services/lookups').LookupDoc }>>([]);

	$effect(() => {
		const u = $firebaseUser;
		if (!u) return;
		const db = getFirebaseDb();
		return subscribeLookupDocs(db, data.kind, u.uid, (r) => {
			rows = r;
		});
	});

	async function remove(id: string) {
		if (!confirm('Delete this entry?')) return;
		const u = $firebaseUser;
		if (!u) return;
		await deleteLookupDoc(getFirebaseDb(), data.kind, id);
	}
</script>

<div class="mx-auto max-w-3xl pb-16">
	<button type="button" class="mb-6 text-sm text-primary hover:underline" onclick={() => goto('/lookups')}>
		← All lookups
	</button>
	<header class="mb-8 flex flex-wrap items-center justify-between gap-4">
		<div>
			<h1 class="font-display text-3xl text-primary">{LOOKUP_LABELS[data.kind]}</h1>
			<p class="mt-1 text-sm text-on-surface-variant">{rows.length} entries</p>
		</div>
		<a
			href="/lookups/{data.kind}/new"
			class="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-on-primary"
		>
			<Plus class="h-4 w-4" aria-hidden="true" /> New
		</a>
	</header>

	<ul class="space-y-2">
		{#each rows as row (row.id)}
			<li class="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
				<span class="font-medium text-on-surface">{lookupDisplayLabel(data.kind, row.data)}</span>
				<div class="flex gap-1">
					<a
						href="/lookups/{data.kind}/{row.id}/edit"
						class="rounded-lg p-2 text-primary hover:bg-white/10"
						aria-label="Edit"
					>
						<Pencil class="h-4 w-4" />
					</a>
					<button type="button" class="rounded-lg p-2 text-error hover:bg-error/10" onclick={() => remove(row.id)} aria-label="Delete">
						<Trash2 class="h-4 w-4" />
					</button>
				</div>
			</li>
		{:else}
			<li class="py-12 text-center text-on-surface-variant">No entries yet.</li>
		{/each}
	</ul>
</div>
