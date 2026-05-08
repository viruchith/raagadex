<script lang="ts" generics="T extends { url: string }">
	import Trash2 from 'lucide-svelte/icons/trash-2';
	import UploadProgressBars from '$lib/components/UploadProgressBars.svelte';

	type ProgressRow = { tempId: string; name: string; pct: number };

	let {
		disabled = false,
		accept = 'audio/mpeg,audio/mp3,audio/wav,audio/flac,audio/x-wav',
		items = $bindable([] as T[]),
		onUploadFile
	}: {
		disabled?: boolean;
		accept?: string;
		items?: T[];
		onUploadFile: (file: File, onProgress: (pct: number) => void) => Promise<T>;
	} = $props();

	let progress = $state<ProgressRow[]>([]);
	let err = $state<string | null>(null);

	function trackLabel(row: T) {
		const r = row as { name?: string; title?: string };
		return r.name ?? r.title ?? 'Audio';
	}

	async function onPick(ev: Event) {
		const input = ev.target as HTMLInputElement;
		const files = Array.from(input.files ?? []);
		input.value = '';
		err = null;
		for (const file of files) {
			const tempId = crypto.randomUUID?.() ?? `t-${Date.now()}`;
			progress = [...progress, { tempId, name: file.name, pct: 0 }];
			try {
				const row = await onUploadFile(file, (pct) => {
					progress = progress.map((p) => (p.tempId === tempId ? { ...p, pct } : p));
				});
				items = [...items, row];
			} catch (e) {
				err = e instanceof Error ? e.message : 'Upload failed';
			} finally {
				progress = progress.filter((p) => p.tempId !== tempId);
			}
		}
	}

	function remove(i: number) {
		items = items.filter((_, j) => j !== i);
	}
</script>

<div class="space-y-4">
	{#if err}
		<p class="text-sm text-error">{err}</p>
	{/if}
	<input
		type="file"
		multiple
		class="text-sm file:mr-3 file:rounded-full file:border-0 file:bg-primary file:px-4 file:py-2 file:text-sm file:font-semibold file:text-on-primary"
		{accept}
		{disabled}
		onchange={onPick}
	/>
	<UploadProgressBars entries={progress.map((p) => ({ id: p.tempId, name: p.name, pct: p.pct }))} />

	{#each items as row, i (row.url + String(i))}
		<div class="rounded-xl border border-white/10 bg-black/20 p-3">
			<p class="mb-2 text-xs uppercase text-outline">{trackLabel(row)}</p>
			<div class="flex flex-wrap items-start justify-between gap-2">
				<audio class="max-w-full flex-1 min-w-[200px]" controls preload="metadata" src={row.url}></audio>
				<button
					type="button"
					class="p-2 text-error hover:bg-error/10 rounded-lg"
					onclick={() => remove(i)}
					aria-label="Remove"
				>
					<Trash2 class="h-4 w-4" />
				</button>
			</div>
		</div>
	{:else}
		<p class="text-sm text-on-surface-variant">No audio files yet.</p>
	{/each}
</div>
