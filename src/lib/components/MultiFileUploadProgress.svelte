<script lang="ts">
	import UploadProgressBars from '$lib/components/UploadProgressBars.svelte';

	type ProgressRow = { tempId: string; name: string; pct: number };

	let {
		accept = '*/*',
		multiple = true,
		disabled = false,
		inputClass = '',
		uploadFn,
		onBatchComplete = undefined
	}: {
		accept?: string;
		multiple?: boolean;
		disabled?: boolean;
		inputClass?: string;
		uploadFn: (file: File, onProgress: (pct: number) => void) => Promise<void>;
		/** Runs after every selected file has been attempted (success or failure). */
		onBatchComplete?: () => void | Promise<void>;
	} = $props();

	let progress = $state<ProgressRow[]>([]);
	let err = $state<string | null>(null);

	async function onPick(ev: Event) {
		const input = ev.target as HTMLInputElement;
		const files = Array.from(input.files ?? []);
		input.value = '';
		err = null;
		for (const file of files) {
			const tempId = crypto.randomUUID?.() ?? `t-${Date.now()}-${file.name}`;
			progress = [...progress, { tempId, name: file.name, pct: 0 }];
			try {
				await uploadFn(file, (pct) => {
					progress = progress.map((p) => (p.tempId === tempId ? { ...p, pct } : p));
				});
			} catch (e) {
				err = e instanceof Error ? e.message : 'Upload failed';
			} finally {
				progress = progress.filter((p) => p.tempId !== tempId);
			}
		}
		await onBatchComplete?.();
	}
</script>

<div class="space-y-3">
	{#if err}
		<p class="text-sm text-error">{err}</p>
	{/if}
	<input
		type="file"
		{multiple}
		class="text-sm file:mr-3 file:rounded-full file:border-0 file:bg-primary file:px-4 file:py-2 file:text-sm file:font-semibold file:text-on-primary {inputClass}"
		{accept}
		{disabled}
		onchange={onPick}
	/>
	<UploadProgressBars entries={progress.map((p) => ({ id: p.tempId, name: p.name, pct: p.pct }))} />
</div>
