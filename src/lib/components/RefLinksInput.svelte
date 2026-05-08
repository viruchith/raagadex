<script lang="ts">
	import Plus from 'lucide-svelte/icons/plus';
	import Trash2 from 'lucide-svelte/icons/trash-2';
	import ExternalLink from 'lucide-svelte/icons/external-link';

	type LinkPreview = { url: string; title?: string; image?: string };

	let {
		urls = $bindable([] as string[]),
		disabled = false
	}: {
		urls?: string[];
		disabled?: boolean;
	} = $props();

	let previews = $state<Record<string, LinkPreview>>({});

	let draft = $state('');
	let loadingUrl = $state<string | null>(null);
	let err = $state<string | null>(null);

	async function fetchPreview(url: string) {
		loadingUrl = url;
		err = null;
		try {
			const r = await fetch(`/api/link-preview?url=${encodeURIComponent(url)}`);
			const j = (await r.json()) as LinkPreview;
			previews = { ...previews, [url]: { url, title: j.title, image: j.image } };
		} catch {
			previews = { ...previews, [url]: { url } };
		} finally {
			loadingUrl = null;
		}
	}

	async function add() {
		const u = draft.trim();
		draft = '';
		if (!u) return;
		try {
			const parsed = new URL(u);
			if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('Invalid URL');
		} catch {
			err = 'Enter a valid http(s) URL';
			return;
		}
		if (urls.includes(u)) return;
		urls = [...urls, u];
		await fetchPreview(u);
	}

	function remove(u: string) {
		urls = urls.filter((x) => x !== u);
		const { [u]: _, ...rest } = previews;
		previews = rest;
	}
</script>

<div class="space-y-4">
	<p class="label-caps">Reference links</p>
	{#if err}
		<p class="text-sm text-error">{err}</p>
	{/if}
	<div class="flex flex-col gap-3 sm:flex-row">
		<input class="glass-input flex-1" placeholder="https://…" bind:value={draft} {disabled} />
		<button
			type="button"
			class="inline-flex items-center justify-center gap-2 rounded-full bg-secondary-container px-5 py-3 text-sm font-semibold text-on-secondary-container disabled:opacity-50"
			{disabled}
			onclick={add}
		>
			<Plus class="h-4 w-4" aria-hidden="true" /> Add
		</button>
	</div>

	<ul class="space-y-3">
		{#each urls as u (u)}
			<li class="rounded-xl border border-white/10 bg-black/20 p-4">
				<div class="flex flex-wrap items-start justify-between gap-3">
					<div class="min-w-0 flex-1">
						{#if loadingUrl === u}
							<p class="text-sm text-on-surface-variant">Fetching preview…</p>
						{:else}
							{#if previews[u]?.image}
								<img src={previews[u].image} alt="" class="mb-2 h-24 w-auto max-w-full rounded-lg object-cover" loading="lazy" />
							{/if}
							<p class="font-medium text-on-surface">{previews[u]?.title ?? u}</p>
							<p class="truncate text-xs text-on-surface-variant">{u}</p>
						{/if}
					</div>
					<div class="flex gap-1">
						<a
							href={u}
							target="_blank"
							rel="noopener noreferrer"
							class="rounded-lg p-2 text-primary hover:bg-white/10"
							aria-label="Open link"
						>
							<ExternalLink class="h-4 w-4" />
						</a>
						<button type="button" class="rounded-lg p-2 text-error hover:bg-error/10" onclick={() => remove(u)} aria-label="Remove">
							<Trash2 class="h-4 w-4" />
						</button>
					</div>
				</div>
			</li>
		{:else}
			<li class="text-sm text-on-surface-variant">No links yet.</li>
		{/each}
	</ul>
</div>
