<script lang="ts">
	import { firebaseUser } from '$lib/stores/auth';
	import Copy from 'lucide-svelte/icons/copy';

	let copied = $state(false);

	function copyUid() {
		const uid = $firebaseUser?.uid;
		if (!uid) return;
		navigator.clipboard?.writeText(uid);
		copied = true;
		setTimeout(() => (copied = false), 2000);
	}
</script>

<div class="mx-auto max-w-3xl">
	<p class="label-caps">Access</p>
	<h1 class="font-display mb-6 text-4xl text-primary">Sharing & permissions</h1>

	<div class="glass-panel space-y-6 rounded-2xl p-8">
		<p class="text-on-surface-variant">
			RaagaDex enforces access in Firebase: you own your songs and lists; students and the public only see what
			your lists explicitly allow. Uploaded audio in Storage remains owner-readable; use reference links in songs
			for material students should open in the browser.
		</p>

		<section>
			<h2 class="font-display text-xl text-primary">Your Firebase UID</h2>
			<p class="mt-2 text-sm text-on-surface-variant">
				Share this with your teacher so they can add you to a shared list.
			</p>
			<div class="mt-4 flex flex-wrap items-center gap-3">
				<code class="rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-on-surface"
					>{$firebaseUser?.uid ?? '—'}</code
				>
				<button
					type="button"
					class="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary"
					onclick={copyUid}
				>
					<Copy class="h-4 w-4" aria-hidden="true" />
					{copied ? 'Copied' : 'Copy'}
				</button>
			</div>
		</section>

		<section>
			<h2 class="font-display text-xl text-primary">How sharing works</h2>
			<ul class="mt-3 list-inside list-disc space-y-2 text-sm text-on-surface-variant">
				<li>Private lists are visible only to you.</li>
				<li>Shared lists grant read access to the song entries referenced in that list for the UIDs you enter.</li>
				<li>Public lists are readable by anyone with the link; song metadata follows list visibility rules.</li>
			</ul>
		</section>
	</div>
</div>
