<script lang="ts">
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import LayoutDashboard from 'lucide-svelte/icons/layout-dashboard';
	import Library from 'lucide-svelte/icons/library';
	import ListMusic from 'lucide-svelte/icons/list-music';
	import Shield from 'lucide-svelte/icons/shield';
	import GraduationCap from 'lucide-svelte/icons/graduation-cap';
	import Database from 'lucide-svelte/icons/database';
	import LogOut from 'lucide-svelte/icons/log-out';
	import { signOutUser } from '$lib/auth/initFirebaseAuth';

	let { children } = $props<{ children: import('svelte').Snippet }>();

	const nav = [
		{ href: '/', label: 'Dashboard', icon: LayoutDashboard },
		{ href: '/library', label: 'Song Library', icon: Library },
		{ href: '/lists', label: 'Song Lists', icon: ListMusic },
		{ href: '/lookups', label: 'Lookups', icon: Database },
		{ href: '/permissions', label: 'Sharing', icon: Shield },
		{ href: '/portal', label: 'Student Portal', icon: GraduationCap }
	];

	function isActive(href: string, path: string) {
		if (href === '/') return path === '/';
		return path === href || path.startsWith(href + '/');
	}
</script>

<div class="flex min-h-0 flex-1">
	<aside
		class="glass-panel fixed left-0 top-0 z-40 hidden h-full w-72 flex-col border-r border-white/5 lg:flex"
		aria-label="Main navigation"
	>
		<div class="p-6">
			<p class="font-display text-2xl italic text-primary">RaagaDex</p>
			<p class="mt-1 text-sm text-on-surface-variant">Carnatic & film archive</p>
			<div class="mt-6 grid gap-2">
				<button
					type="button"
					class="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-on-primary shadow-lg transition hover:bg-primary/90"
					onclick={() => goto('/carnatic-songs/new')}
				>
					Add carnatic song
				</button>
				<button
					type="button"
					class="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold text-primary transition hover:bg-white/5"
					onclick={() => goto('/film-songs/new')}
				>
					Add film song
				</button>
			</div>
		</div>
		<nav class="flex flex-1 flex-col gap-1 overflow-y-auto px-3 pb-8" aria-label="Primary">
			{#each nav as item}
				{@const Icon = item.icon}
				<a
					href={item.href}
					class="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition {isActive(
						item.href,
						$page.url.pathname
					)
						? 'border-l-2 border-primary bg-white/5 text-primary'
						: 'text-on-surface-variant hover:bg-white/5 hover:text-on-surface'}"
				>
					<Icon class="h-5 w-5 shrink-0 opacity-90" aria-hidden="true" />
					{item.label}
				</a>
			{/each}
		</nav>
		<div class="border-t border-white/10 p-4">
			<button
				type="button"
				class="flex w-full items-center justify-center gap-2 rounded-full border border-white/15 py-3 text-sm text-on-surface-variant transition hover:bg-white/5 hover:text-on-surface"
				onclick={() => signOutUser()}
			>
				<LogOut class="h-4 w-4" aria-hidden="true" />
				Sign out
			</button>
		</div>
	</aside>

	<div class="flex min-h-0 flex-1 flex-col lg:pl-72">
		<header
			class="sticky top-0 z-30 flex items-center justify-between border-b border-white/5 bg-background/70 px-4 py-3 backdrop-blur-xl lg:hidden"
		>
			<span class="font-display text-lg italic text-primary">RaagaDex</span>
			<button
				type="button"
				class="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-on-primary"
				onclick={() => goto('/carnatic-songs/new')}>Add</button
			>
		</header>
		<main class="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-6 lg:px-12">
			{@render children()}
		</main>
	</div>
</div>
