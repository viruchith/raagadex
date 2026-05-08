<script lang="ts">
	import { getFirebaseDb } from '$lib/firebase/client';
	import { getFirebasePublicConfig } from '$lib/firebase/env';
	import { firebaseUser } from '$lib/stores/auth';
	import { addTodoItem, subscribeMyTodos } from '$lib/services/todos';

	let todos = $state<Array<{ id: string; item: { text: string; createdAt: number } }>>([]);
	let todoText = $state('');
	let todoBusy = $state(false);
	let todoErr = $state<string | null>(null);

	$effect(() => {
		const cfg = getFirebasePublicConfig();
		if (!cfg.isConfigured) return;
		const u = $firebaseUser;
		if (!u) return;
		return subscribeMyTodos(getFirebaseDb(), u.uid, (rows) => {
			todos = rows;
		});
	});

	async function addTodo() {
		todoErr = null;
		const u = $firebaseUser;
		if (!u || !todoText.trim()) return;
		todoBusy = true;
		try {
			await addTodoItem(getFirebaseDb(), u.uid, todoText);
			todoText = '';
		} catch (e) {
			todoErr = e instanceof Error ? e.message : 'Failed to add todo';
		} finally {
			todoBusy = false;
		}
	}
</script>

<div class="mx-auto max-w-4xl">
	<header class="mb-6">
		<h1 class="font-display text-4xl text-primary">TODOs</h1>
		<p class="mt-2 text-on-surface-variant">Track your pending tasks in one place.</p>
	</header>

	<div class="glass-panel rounded-2xl p-6">
		{#if todoErr}
			<p class="mb-3 text-sm text-error">{todoErr}</p>
		{/if}
		<div class="mb-4 flex flex-col gap-2 sm:flex-row">
			<input
				class="glass-input flex-1"
				placeholder="Add a task..."
				bind:value={todoText}
				onkeydown={(e) => e.key === 'Enter' && addTodo()}
			/>
			<button
				type="button"
				class="rounded-full bg-secondary-container px-5 py-2.5 text-sm font-semibold text-on-secondary-container disabled:opacity-50"
				disabled={todoBusy}
				onclick={addTodo}
			>
				Add
			</button>
		</div>
		<div class="overflow-x-auto">
			<table class="w-full min-w-[340px] border-collapse text-left text-sm">
				<thead>
					<tr class="border-b border-white/10 bg-black/20">
						<th scope="col" class="px-3 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-primary/85">
							Task
						</th>
						<th
							scope="col"
							class="w-[180px] px-3 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-primary/85"
						>
							Created
						</th>
					</tr>
				</thead>
				<tbody>
					{#each todos as row (row.id)}
						<tr class="border-b border-white/5 align-top">
							<td class="px-3 py-3 text-on-surface break-words">{row.item.text}</td>
							<td class="px-3 py-3 text-xs text-on-surface-variant">
								{new Date(row.item.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
							</td>
						</tr>
					{:else}
						<tr>
							<td colspan="2" class="px-3 py-5 text-sm text-on-surface-variant">No todos yet.</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</div>
