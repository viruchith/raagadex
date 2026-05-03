<script lang="ts">
	import { getFirebaseDb } from '$lib/firebase/client';
	import {
		searchLookupPrefix,
		lookupDisplayLabel,
		getLookupDoc,
		type LookupDoc
	} from '$lib/services/lookups';
	import type { LookupCollection } from '$lib/firestore/collections';
	import ChevronsUpDown from 'lucide-svelte/icons/chevrons-up-down';

	let {
		collection,
		ownerId,
		label,
		valueId = $bindable<string | null>(null),
		required = false,
		disabled = false,
		onChange = undefined
	}: {
		collection: LookupCollection;
		ownerId: string;
		label: string;
		valueId?: string | null;
		required?: boolean;
		disabled?: boolean;
		onChange?: (id: string | null) => void;
	} = $props();

	let q = $state('');
	let open = $state(false);
	let loading = $state(false);
	let rows = $state<Array<{ id: string; data: LookupDoc }>>([]);
	let selectedLabel = $state('');

	$effect(() => {
		if (!valueId || !ownerId) {
			selectedLabel = '';
			return;
		}
		let cancelled = false;
		(async () => {
			const db = getFirebaseDb();
			const row = await getLookupDoc(db, collection, valueId);
			if (!cancelled && row) selectedLabel = lookupDisplayLabel(collection, row.data);
		})();
		return () => {
			cancelled = true;
		};
	});

	let timer: ReturnType<typeof setTimeout> | null = null;
	function scheduleSearch(term: string) {
		if (timer) clearTimeout(timer);
		timer = setTimeout(async () => {
			if (!ownerId) return;
			loading = true;
			try {
				const db = getFirebaseDb();
				rows = await searchLookupPrefix(db, collection, ownerId, term, 40);
			} finally {
				loading = false;
			}
		}, 200);
	}

	function pick(id: string | null, data?: LookupDoc) {
		valueId = id;
		selectedLabel = data ? lookupDisplayLabel(collection, data) : '';
		onChange?.(id);
		open = false;
		q = '';
	}

	function clear() {
		valueId = null;
		selectedLabel = '';
		onChange?.(null);
	}
</script>

<div class="relative">
	<p class="label-caps mb-1 pl-1">{label}{required ? ' *' : ''}</p>
	<div class="relative flex gap-2">
		<button
			type="button"
			disabled={disabled}
			class="glass-input flex flex-1 items-center justify-between gap-2 py-3 text-left disabled:opacity-50"
			onclick={() => {
				open = !open;
				if (open) scheduleSearch('');
			}}
		>
			<span class="truncate">{selectedLabel || (required ? 'Select…' : 'Optional — select…')}</span>
			<ChevronsUpDown class="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
		</button>
		{#if !required}
			<button type="button" class="rounded-full border border-white/15 px-3 text-xs text-on-surface-variant hover:bg-white/5" onclick={clear}
				>Clear</button
			>
		{/if}
	</div>

	{#if open}
		<div
			class="absolute z-50 mt-2 max-h-72 w-full overflow-auto rounded-2xl border border-white/15 bg-surface-container-high py-2 shadow-xl"
		>
			<input
				class="glass-input mx-2 mb-2"
				placeholder="Search…"
				bind:value={q}
				oninput={() => scheduleSearch(q)}
			/>
			{#if loading}
				<p class="px-4 py-3 text-sm text-on-surface-variant">Searching…</p>
			{:else}
				{#each rows as row (row.id)}
					<button
						type="button"
						class="flex w-full px-4 py-2 text-left text-sm hover:bg-white/10"
						onclick={() => pick(row.id, row.data)}
					>
						{lookupDisplayLabel(collection, row.data)}
					</button>
				{:else}
					<p class="px-4 py-3 text-sm text-on-surface-variant">No matches. Add one under Lookups.</p>
				{/each}
			{/if}
		</div>
	{/if}
</div>
