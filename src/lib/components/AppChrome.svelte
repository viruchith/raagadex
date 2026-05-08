<script lang="ts">
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import LayoutDashboard from 'lucide-svelte/icons/layout-dashboard';
	import Library from 'lucide-svelte/icons/library';
	import ListMusic from 'lucide-svelte/icons/list-music';
	import ListTodo from 'lucide-svelte/icons/list-todo';
	import Shield from 'lucide-svelte/icons/shield';
	import GraduationCap from 'lucide-svelte/icons/graduation-cap';
	import Database from 'lucide-svelte/icons/database';
	import LogOut from 'lucide-svelte/icons/log-out';
	import Menu from 'lucide-svelte/icons/menu';
	import X from 'lucide-svelte/icons/x';
	import { signOutUser } from '$lib/auth/initFirebaseAuth';

	let { children } = $props<{ children: import('svelte').Snippet }>();

	let mobileNavOpen = $state(false);

	const nav = [
		{ href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
		{ href: '/library', label: 'Song Library', icon: Library },
		{ href: '/lists', label: 'Song Lists', icon: ListMusic },
		{ href: '/todos', label: 'TODOs', icon: ListTodo },
		{ href: '/lookups', label: 'Lookups', icon: Database },
		{ href: '/permissions', label: 'Sharing', icon: Shield },
		{ href: '/portal', label: 'Student Portal', icon: GraduationCap }
	];

	const BREADCRUMB_LABELS: Record<string, string> = {
		dashboard: 'Dashboard',
		library: 'Song library',
		lists: 'Song lists',
		todos: 'TODOs',
		lookups: 'Lookups',
		permissions: 'Sharing',
		portal: 'Student portal',
		'carnatic-songs': 'Carnatic songs',
		'film-songs': 'Film songs',
		edit: 'Edit',
		'edit-song': 'Edit list song',
		new: 'New'
	};

	const breadcrumbs = $derived.by(() => {
		const path = $page.url.pathname;
		const parts = path.split('/').filter(Boolean);
		const crumbs: Array<{ href: string; label: string }> = [{ href: '/dashboard', label: 'Home' }];
		let acc = '';
		for (const part of parts) {
			acc += `/${part}`;
			const looksLikeId = /^[A-Za-z0-9_-]{8,}$/.test(part);
			const label = looksLikeId
				? 'Details'
				: (BREADCRUMB_LABELS[part] ?? part.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()));
			crumbs.push({ href: acc, label });
		}
		if (crumbs.length > 1 && crumbs[1]?.label === 'Dashboard') {
			return crumbs.slice(1);
		}
		return crumbs;
	});

	function isActive(href: string, path: string) {
		return path === href || path.startsWith(href + '/');
	}

	function closeMobileNav() {
		mobileNavOpen = false;
	}

	$effect(() => {
		void $page.url.pathname;
		mobileNavOpen = false;
	});
</script>

{#snippet sidebarInner(closeMobile?: () => void)}
	<div class="p-6">
		<div class="flex items-start justify-between gap-3">
			<div>
				<p class="font-display text-2xl italic text-primary">RaagaDex</p>
				<p class="mt-1 text-sm text-on-surface-variant">Carnatic & film archive</p>
			</div>
			{#if closeMobile}
				<button
					type="button"
					class="-mr-2 rounded-lg p-2 text-on-surface-variant transition hover:bg-white/10"
					onclick={closeMobile}
					aria-label="Close menu"
				>
					<X class="h-6 w-6" aria-hidden="true" />
				</button>
			{/if}
		</div>
		<div class="mt-6 grid gap-2">
			<button
				type="button"
				class="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-on-primary shadow-lg transition hover:bg-primary/90"
				onclick={() => {
					void goto('/carnatic-songs/new');
					closeMobile?.();
				}}
			>
				Add carnatic song
			</button>
			<button
				type="button"
				class="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold text-primary transition hover:bg-white/5"
				onclick={() => {
					void goto('/film-songs/new');
					closeMobile?.();
				}}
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
				onclick={() => closeMobile?.()}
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
			onclick={() => {
				closeMobile?.();
				void signOutUser();
			}}
		>
			<LogOut class="h-4 w-4" aria-hidden="true" />
			Sign out
		</button>
	</div>
{/snippet}

<div class="flex min-h-0 flex-1">
	<aside
		class="glass-panel fixed left-0 top-0 z-40 hidden h-full w-[min(100%,18rem)] flex-col border-r border-white/5 sm:w-72 lg:flex"
		aria-label="Main navigation"
	>
		{@render sidebarInner()}
	</aside>

	{#if mobileNavOpen}
		<div
			class="fixed inset-0 z-50 lg:hidden"
			role="presentation"
		>
			<button
				type="button"
				class="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
				aria-label="Close menu"
				onclick={closeMobileNav}
			></button>
			<div
				id="mobile-nav-drawer"
				class="glass-panel absolute left-0 top-0 flex h-full w-[min(100vw-2rem,18rem)] max-w-[min(100vw-2rem,18rem)] flex-col border-r border-white/5 shadow-2xl sm:w-72"
				role="dialog"
				aria-modal="true"
				aria-label="Main navigation"
			>
				{@render sidebarInner(closeMobileNav)}
			</div>
		</div>
	{/if}

	<div class="flex min-h-0 flex-1 flex-col lg:pl-72">
		<header
			class="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-white/5 bg-background/70 px-4 py-3 backdrop-blur-xl lg:hidden"
		>
			<div class="flex min-w-0 flex-1 items-center gap-2">
				<button
					type="button"
					class="shrink-0 rounded-lg p-2 text-on-surface transition hover:bg-white/10"
					aria-expanded={mobileNavOpen}
					aria-controls="mobile-nav-drawer"
					aria-label="Open menu"
					onclick={() => (mobileNavOpen = true)}
				>
					<Menu class="h-6 w-6" aria-hidden="true" />
				</button>
				<span class="truncate font-display text-lg italic text-primary">RaagaDex</span>
			</div>
			<button
				type="button"
				class="shrink-0 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-on-primary"
				onclick={() => goto('/carnatic-songs/new')}
			>
				Add
			</button>
		</header>
		<main class="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-6 lg:px-12">
			<nav aria-label="Breadcrumb" class="mb-5 overflow-x-auto">
				<ol class="flex min-w-max items-center gap-2 text-xs text-on-surface-variant sm:text-sm">
					{#each breadcrumbs as crumb, i (crumb.href + crumb.label)}
						<li class="flex items-center gap-2">
							{#if i > 0}
								<span aria-hidden="true" class="text-outline">/</span>
							{/if}
							{#if i === breadcrumbs.length - 1}
								<span class="font-medium text-on-surface">{crumb.label}</span>
							{:else}
								<a href={crumb.href} class="hover:text-primary hover:underline">{crumb.label}</a>
							{/if}
						</li>
					{/each}
				</ol>
			</nav>
			{@render children()}
		</main>
	</div>
</div>
