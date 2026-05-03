<script lang="ts">
	import { goto } from '$app/navigation';
	import { getFirebaseDb } from '$lib/firebase/client';
	import { firebaseUser } from '$lib/stores/auth';
	import { createSongList } from '$lib/services/songLists';
	import type { ListVisibility } from '$lib/models/schema';

	let title = $state('');
	let description = $state('');
	let visibility = $state<ListVisibility>('private');
	let pinned = $state(false);
	let studentUid = $state('');
	let err = $state<string | null>(null);
	let busy = $state(false);

	async function save() {
		err = null;
		busy = true;
		try {
			const u = $firebaseUser;
			if (!u) throw new Error('Not signed in');
			const sharedWith: Record<string, boolean> = {};
			if (visibility === 'shared' && studentUid.trim()) {
				sharedWith[studentUid.trim()] = true;
			}
			const id = await createSongList(getFirebaseDb(), u.uid, {
				title,
				description,
				pinned,
				visibility,
				sharedWith,
				items: {}
			});
			goto(`/lists/${id}`);
		} catch (e) {
			err = e instanceof Error ? e.message : 'Could not create list';
		} finally {
			busy = false;
		}
	}
</script>

<div class="mx-auto max-w-xl pb-16">
	<h1 class="font-display mb-8 text-3xl text-primary">New song list</h1>
	{#if err}
		<p class="mb-6 rounded-xl border border-error/40 bg-error/10 p-4 text-sm text-error">{err}</p>
	{/if}
	<div class="glass-panel flex flex-col gap-4 rounded-2xl p-6">
		<div>
			<p class="label-caps mb-2 pl-1">Title</p>
			<input class="glass-input" bind:value={title} placeholder="December kutcheri" />
		</div>
		<div>
			<p class="label-caps mb-2 pl-1">Description</p>
			<textarea class="glass-input min-h-[100px] rounded-2xl" bind:value={description} ></textarea>
		</div>
		<label class="flex cursor-pointer items-center gap-3 rounded-2xl border border-white/10 bg-black/15 px-4 py-3">
			<input type="checkbox" bind:checked={pinned} class="rounded border-white/30" />
			<span class="text-sm text-on-surface">Pin on dashboard</span>
		</label>
		<div>
			<p class="label-caps mb-2 pl-1">Visibility</p>
			<select class="glass-input" bind:value={visibility}>
				<option value="private">Private</option>
				<option value="shared">Shared with student (UID)</option>
				<option value="public">Public read-only</option>
			</select>
		</div>
		{#if visibility === 'shared'}
			<div>
				<p class="label-caps mb-2 pl-1">Student Firebase UID</p>
				<input class="glass-input" bind:value={studentUid} placeholder="Paste UID from student" />
			</div>
		{/if}
		<button
			type="button"
			class="mt-4 rounded-full bg-primary py-3 text-sm font-semibold text-on-primary disabled:opacity-50"
			disabled={busy}
			onclick={save}
		>
			Create list
		</button>
	</div>
</div>
