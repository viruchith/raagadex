<script lang="ts">
	/** In-flight uploads: show filename and 0–100% bar for each. */
	export type UploadProgressEntry = { id: string; name: string; pct: number };

	let { entries }: { entries: UploadProgressEntry[] } = $props();
</script>

{#if entries.length}
	<ul class="space-y-2 text-sm" aria-live="polite">
		{#each entries as p (p.id)}
			<li class="rounded-xl border border-white/10 bg-black/25 px-3 py-2">
				<div class="flex justify-between gap-2">
					<span class="truncate text-on-surface-variant">{p.name}</span>
					<span class="shrink-0 tabular-nums">{p.pct}%</span>
				</div>
				<div class="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
					<div class="h-full bg-primary transition-[width]" style="width: {p.pct}%"></div>
				</div>
			</li>
		{/each}
	</ul>
{/if}
