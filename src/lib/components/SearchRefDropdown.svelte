<script lang="ts">
	import { getFirebaseDb } from '$lib/firebase/client';
	import {
		searchLookupPrefix,
		lookupDisplayLabel,
		getLookupDoc,
		createLookupQuick,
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
		onChange = undefined,
		allowInlineCreate = false
	}: {
		collection: LookupCollection;
		ownerId: string;
		label: string;
		valueId?: string | null;
		required?: boolean;
		disabled?: boolean;
		onChange?: (id: string | null) => void;
		allowInlineCreate?: boolean;
	} = $props();

	let q = $state('');
	let open = $state(false);
	let loading = $state(false);
	let rows = $state<Array<{ id: string; data: LookupDoc }>>([]);
	let selectedLabel = $state('');
	let showCreateModal = $state(false);
	let createName = $state('');
	let createDescription = $state('');
	let creating = $state(false);
	let createErr = $state<string | null>(null);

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
			} catch (e) {
				console.warn('[lookup search]', collection, e);
				rows = [];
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

	async function quickCreate() {
		createErr = null;
		const name = createName.trim();
		if (!name) {
			createErr = collection === 'movies' ? 'Title is required' : 'Name is required';
			return;
		}
		creating = true;
		try {
			const id = await createLookupQuick(getFirebaseDb(), collection, ownerId, name, createDescription);
			const rowsNext = await searchLookupPrefix(getFirebaseDb(), collection, ownerId, '', 40);
			rows = rowsNext;
			const created = rowsNext.find((r) => r.id === id);
			pick(id, created?.data);
			showCreateModal = false;
			createName = '';
			createDescription = '';
		} catch (e) {
			createErr = e instanceof Error ? e.message : 'Create failed';
		} finally {
			creating = false;
		}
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
				{#if allowInlineCreate}
					<button
						type="button"
						class="mx-2 mb-2 w-[calc(100%-1rem)] rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 text-left text-sm font-semibold text-primary hover:bg-primary/15"
						onclick={() => {
							createName = q.trim();
							createDescription = '';
							createErr = null;
							showCreateModal = true;
						}}
					>
						+ Add new {label}
					</button>
				{/if}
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

	{#if showCreateModal}
		<div class="fixed inset-0 z-[220] flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
			<div class="glass-panel w-full max-w-md rounded-2xl p-5">
				<h3 class="font-display text-xl text-primary">Add {label}</h3>
				{#if createErr}
					<p class="mt-3 rounded-xl border border-error/40 bg-error/10 p-3 text-sm text-error">{createErr}</p>
				{/if}
				<div class="mt-4 space-y-3">
					<div>
						<p class="label-caps mb-1 pl-1">{collection === 'movies' ? 'Title' : 'Name'} *</p>
						<input class="glass-input" bind:value={createName} />
					</div>
					<div>
						<p class="label-caps mb-1 pl-1">Description</p>
						<textarea class="glass-input min-h-[100px] rounded-2xl" bind:value={createDescription}></textarea>
					</div>
				</div>
				<div class="mt-5 flex justify-end gap-2">
					<button
						type="button"
						class="rounded-full border border-white/20 px-4 py-2 text-sm text-on-surface"
						onclick={() => (showCreateModal = false)}
					>
						Cancel
					</button>
					<button
						type="button"
						class="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-on-primary disabled:opacity-60"
						disabled={creating}
						onclick={quickCreate}
					>
						{creating ? 'Saving…' : 'Save'}
					</button>
				</div>
			</div>
		</div>
	{/if}
</div>
