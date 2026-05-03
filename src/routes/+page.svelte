<script lang="ts">
	import { browser } from '$app/environment';
	import Music2 from 'lucide-svelte/icons/music-2';
	import Library from 'lucide-svelte/icons/library';
	import ListMusic from 'lucide-svelte/icons/list-music';
	import Database from 'lucide-svelte/icons/database';
	import Share2 from 'lucide-svelte/icons/share-2';
	import Sparkles from 'lucide-svelte/icons/sparkles';
	import GraduationCap from 'lucide-svelte/icons/graduation-cap';
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import { authReady, firebaseUser } from '$lib/stores/auth';

	const canonical = 'https://raagadex.web.app/';

	const features = [
		{
			title: 'Dual repertoire',
			body: 'Dedicated spaces for Carnatic compositions and film songs—each with the fields performers actually use, from ragam and thaalam to decade and movie credits.',
			icon: Music2
		},
		{
			title: 'Living song library',
			body: 'Search and paginate your archive, attach recordings and scores, and keep uniqueness notes beside every title so similar krithis stay distinguishable.',
			icon: Library
		},
		{
			title: 'Curated lists',
			body: 'Build concert sets and teaching paths with drag-and-drop ordering, per-song notes, and pinned lists right on your dashboard with rich previews.',
			icon: ListMusic
		},
		{
			title: 'Shared lookups',
			body: 'Maintain ragams, thaalams, composers, movies, and more as reusable references—searchable everywhere you edit so metadata stays consistent.',
			icon: Database
		},
		{
			title: 'Teaching-ready sharing',
			body: 'Private, shared-with-student, or public read-only lists—plus a student portal—so you control what learners see without duplicating files.',
			icon: Share2
		},
		{
			title: 'Built for longevity',
			body: 'Cloud-backed, version-aware, and tuned for musicians who treat their repertoire as a lifelong archive—not a spreadsheet.',
			icon: Sparkles
		}
	] as const;
</script>

<svelte:head>
	<title>RaagaDex — Carnatic & film music archive for performers and teachers</title>
	<meta
		name="description"
		content="RaagaDex helps Indian classical musicians organize Carnatic and film songs, lookups, recordings, and shareable lists for concerts and teaching—all in one secure web archive."
	/>
	<meta
		name="keywords"
		content="Carnatic music software, film song archive, ragam database, music teacher app, concert repertoire, Indian classical music organizer, RaagaDex"
	/>
	<link rel="canonical" href={canonical} />
	<meta property="og:type" content="website" />
	<meta property="og:url" content={canonical} />
	<meta property="og:title" content="RaagaDex — Digital archive for Carnatic & film music" />
	<meta
		property="og:description"
		content="Organize compositions, lookups, media, and shareable lists for performance and teaching in one modern archive."
	/>
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="RaagaDex — Carnatic & film music archive" />
	<meta
		name="twitter:description"
		content="Organize compositions, lookups, media, and shareable lists for performance and teaching."
	/>
</svelte:head>

<a
	href="#main-content"
	class="focus:bg-primary focus:text-on-primary sr-only rounded px-3 py-2 focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100]"
	>Skip to content</a>

<div class="landing relative isolate min-h-[calc(100dvh-3rem)] overflow-x-hidden pb-20 pt-4 sm:pb-28">
	<div class="landing__mesh pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
		<div class="landing__blob landing__blob--a"></div>
		<div class="landing__blob landing__blob--b"></div>
		<div class="landing__blob landing__blob--c"></div>
		<div class="landing__grid"></div>
	</div>

	<header
		class="landing__nav sticky top-0 z-50 mx-auto mb-12 flex max-w-6xl items-center justify-between gap-4 px-4 sm:px-6"
	>
		<a href="/" class="font-display text-xl italic text-primary transition hover:opacity-90 sm:text-2xl">RaagaDex</a>
		<nav class="flex flex-wrap items-center justify-end gap-2 sm:gap-4" aria-label="Marketing">
			<a
				href="#features"
				class="rounded-full px-3 py-2 text-sm text-on-surface-variant transition hover:bg-white/10 hover:text-on-surface"
				>Features</a>
			<a
				href="#for-teachers"
				class="hidden rounded-full px-3 py-2 text-sm text-on-surface-variant transition hover:bg-white/10 hover:text-on-surface sm:inline"
				>For teachers</a>
			{#if browser && $authReady && $firebaseUser}
				<a
					href="/dashboard"
					class="rounded-full border border-secondary/40 bg-secondary-container/20 px-4 py-2 text-sm font-semibold text-secondary transition hover:bg-secondary-container/35"
					>Dashboard</a>
			{/if}
			<a
				href="/login"
				class="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-on-primary shadow-lg shadow-primary/15 transition hover:bg-primary/90"
				>Sign in</a>
		</nav>
	</header>

	<main id="main-content" class="mx-auto max-w-6xl px-4 sm:px-6">
		<section class="landing__hero relative z-10 px-2 py-10 text-center sm:py-16 md:py-20" aria-labelledby="hero-heading">
			<div class="landing__badge mx-auto mb-8 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
				<Sparkles class="h-3.5 w-3.5" aria-hidden="true" />
				Music knowledge system
			</div>
			<h1 id="hero-heading" class="landing__title font-display mx-auto max-w-4xl text-balance text-4xl font-light leading-tight sm:text-5xl md:text-6xl">
				Your repertoire,
				<span class="landing__title-accent block sm:inline">illuminated.</span>
			</h1>
			<p
				class="landing__hero-lede mx-auto mt-8 max-w-2xl px-1 text-lg leading-relaxed text-on-surface-variant sm:text-xl"
			>
				A refined workspace for <strong class="font-medium text-on-surface">Carnatic</strong> and
				<strong class="font-medium text-on-surface">film</strong> musicians—catalog pieces, wire up ragams and movies,
				and share curated paths with students without losing the thread.
			</p>
			<div class="landing__hero-cta mt-12 flex flex-wrap items-center justify-center gap-4">
				<a
					href="/login"
					class="landing__cta-primary inline-flex items-center gap-2 rounded-full bg-primary px-8 py-4 text-base font-semibold text-on-primary shadow-xl shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary/95"
				>
					Start free <ArrowRight class="h-5 w-5" aria-hidden="true" />
				</a>
				{#if browser && $authReady && $firebaseUser}
					<a
						href="/dashboard"
						class="inline-flex items-center gap-2 rounded-full border border-white/20 px-8 py-4 text-base font-semibold text-on-surface transition hover:bg-white/5"
					>
						Open your archive
					</a>
				{:else}
					<a
						href="#features"
						class="inline-flex items-center gap-2 rounded-full border border-white/20 px-8 py-4 text-base font-semibold text-on-surface transition hover:bg-white/5"
					>
						See features
					</a>
				{/if}
			</div>

			<div class="landing__wave mt-16 text-secondary/40" aria-hidden="true">
				<svg class="mx-auto h-12 w-full max-w-3xl" viewBox="0 0 1200 120" fill="none" xmlns="http://www.w3.org/2000/svg">
					<path
						class="landing__wave-path"
						d="M0 60 C200 100 400 20 600 60 C800 100 1000 20 1200 60 L1200 120 L0 120 Z"
						fill="currentColor"
						fill-opacity="0.08"
					/>
					<path
						class="landing__wave-line"
						d="M0 55 C200 95 400 15 600 55 C800 95 1000 15 1200 55"
						stroke="currentColor"
						stroke-width="1.5"
						stroke-opacity="0.35"
					/>
				</svg>
			</div>
		</section>

		<section id="features" class="mt-8 scroll-mt-28" aria-labelledby="features-heading">
			<div class="text-center">
				<h2 id="features-heading" class="font-display text-3xl text-primary md:text-4xl">Everything in concert</h2>
				<p class="mx-auto mt-4 max-w-2xl text-on-surface-variant">
					Designed around how performers prepare—not generic note apps or scattered folders.
				</p>
			</div>
			<ul class="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
				{#each features as item, i (item.title)}
					{@const Icon = item.icon}
					<li
						class="landing__card glass-panel group relative overflow-hidden rounded-2xl border border-white/10 p-8 transition duration-500 hover:border-primary/35"
						style="animation-delay: {i * 70}ms"
					>
						<div
							class="mb-5 inline-flex rounded-xl bg-secondary-container/25 p-3 text-secondary transition group-hover:scale-105 group-hover:bg-secondary-container/40"
						>
							<Icon class="h-7 w-7" aria-hidden="true" />
						</div>
						<h3 class="font-display text-xl text-on-surface">{item.title}</h3>
						<p class="mt-3 text-sm leading-relaxed text-on-surface-variant">{item.body}</p>
					</li>
				{/each}
			</ul>
		</section>

		<section
			id="for-teachers"
			class="landing__spotlight relative mt-24 scroll-mt-28 overflow-hidden rounded-3xl border border-white/10 px-8 py-14 text-center sm:px-14"
			aria-labelledby="teachers-heading"
		>
			<div class="landing__spotlight-glow pointer-events-none absolute inset-0 -z-10" aria-hidden="true"></div>
			<GraduationCap class="mx-auto h-12 w-12 text-secondary" aria-hidden="true" />
			<h2 id="teachers-heading" class="font-display mt-6 text-3xl text-primary md:text-4xl">For vidwans and guides</h2>
			<p class="mx-auto mt-5 max-w-2xl text-lg text-on-surface-variant">
				Pin milestone lists to your dashboard, share read-only sets publicly, or invite named students—without handing over your whole library.
			</p>
			<a
				href="/login"
				class="landing__cta-secondary mt-10 inline-flex items-center gap-2 rounded-full border border-primary/40 px-8 py-3 text-sm font-semibold text-primary transition hover:bg-primary/10"
			>
				Sign in to explore <ArrowRight class="h-4 w-4" aria-hidden="true" />
			</a>
		</section>
	</main>
</div>

<style>
	.landing__mesh {
		opacity: 1;
	}

	.landing__blob {
		position: absolute;
		border-radius: 50%;
		filter: blur(80px);
		animation: landing-float 22s ease-in-out infinite;
	}

	.landing__blob--a {
		left: -10%;
		top: -15%;
		width: min(52vw, 28rem);
		height: min(52vw, 28rem);
		background: radial-gradient(circle, rgba(255, 230, 186, 0.35) 0%, transparent 70%);
		animation-delay: 0s;
	}

	.landing__blob--b {
		right: -15%;
		top: 10%;
		width: min(45vw, 24rem);
		height: min(45vw, 24rem);
		background: radial-gradient(circle, rgba(192, 193, 255, 0.28) 0%, transparent 68%);
		animation-delay: -7s;
		animation-duration: 26s;
	}

	.landing__blob--c {
		left: 25%;
		bottom: -20%;
		width: min(60vw, 32rem);
		height: min(40vw, 22rem);
		background: radial-gradient(circle, rgba(230, 201, 148, 0.12) 0%, transparent 65%);
		animation-delay: -12s;
		animation-duration: 30s;
	}

	.landing__grid {
		position: absolute;
		inset: 0;
		background-image:
			linear-gradient(rgba(226, 224, 247, 0.04) 1px, transparent 1px),
			linear-gradient(90deg, rgba(226, 224, 247, 0.04) 1px, transparent 1px);
		background-size: 48px 48px;
		mask-image: radial-gradient(ellipse 80% 60% at 50% 30%, black 20%, transparent 100%);
	}

	.landing__title-accent {
		background: linear-gradient(115deg, var(--color-primary) 0%, #fff8e8 45%, var(--color-secondary) 100%);
		background-size: 200% auto;
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
		animation: landing-shimmer 8s ease-in-out infinite;
	}

	.landing__badge {
		animation: landing-fade-up 0.9s ease-out both;
	}

	.landing__title {
		animation: landing-fade-up 0.9s ease-out 0.08s both;
	}

	/* Opacity-only: avoids transform + overflow clipping bugs with flex/min-h-0 ancestors */
	.landing__hero-lede {
		animation: landing-fade-in 0.85s ease-out 0.16s both;
	}

	.landing__hero-cta {
		animation: landing-fade-in 0.85s ease-out 0.24s both;
	}

	.landing__card {
		animation: landing-fade-up 0.85s ease-out both;
	}

	.landing__wave-path {
		animation: landing-wave-fill 10s ease-in-out infinite;
	}

	.landing__wave-line {
		animation: landing-wave-draw 12s ease-in-out infinite;
	}

	.landing__cta-primary:hover {
		box-shadow:
			0 20px 50px rgba(255, 230, 186, 0.18),
			0 0 0 1px rgba(255, 230, 186, 0.25);
	}

	.landing__spotlight-glow {
		background:
			radial-gradient(ellipse 90% 80% at 50% 0%, rgba(192, 193, 255, 0.18), transparent 55%),
			radial-gradient(ellipse 70% 50% at 80% 100%, rgba(255, 230, 186, 0.08), transparent 50%);
	}

	@keyframes landing-float {
		0%,
		100% {
			transform: translate(0, 0) scale(1);
		}
		33% {
			transform: translate(3%, -4%) scale(1.05);
		}
		66% {
			transform: translate(-4%, 3%) scale(0.96);
		}
	}

	@keyframes landing-shimmer {
		0%,
		100% {
			background-position: 0% 50%;
		}
		50% {
			background-position: 100% 50%;
		}
	}

	@keyframes landing-fade-up {
		from {
			opacity: 0;
			transform: translateY(18px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@keyframes landing-fade-in {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	@keyframes landing-wave-fill {
		0%,
		100% {
			opacity: 0.55;
			transform: scaleX(1);
		}
		50% {
			opacity: 1;
			transform: scaleX(1.02);
		}
	}

	@keyframes landing-wave-draw {
		0%,
		100% {
			stroke-dashoffset: 0;
			opacity: 0.5;
		}
		50% {
			opacity: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.landing__blob,
		.landing__title-accent,
		.landing__badge,
		.landing__title,
		.landing__hero-lede,
		.landing__hero-cta,
		.landing__card,
		.landing__wave-path,
		.landing__wave-line {
			animation: none !important;
		}

		.landing__title-accent {
			background: linear-gradient(115deg, var(--color-primary), var(--color-secondary));
			-webkit-background-clip: text;
			background-clip: text;
		}

		.landing__badge,
		.landing__title,
		.landing__hero-lede,
		.landing__hero-cta,
		.landing__card {
			opacity: 1;
			transform: none;
		}
	}
</style>
