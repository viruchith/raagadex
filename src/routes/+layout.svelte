<script lang="ts">
	import './layout.css';
	import { onMount } from 'svelte';
	import { startAuthListener } from '$lib/auth/initFirebaseAuth';
	import { APP_VERSION } from '$lib/appVersion';
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();

	const siteUrl = 'https://raagadex.web.app';
	const structuredData = {
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'WebSite',
				'@id': `${siteUrl}/#website`,
				url: siteUrl,
				name: 'RaagaDex',
				description:
					'RaagaDex is a modern digital repository for Indian classical musicians to store Carnatic and film songs, manage ragams and thaalams, create song lists, and share learning paths with students securely.',
				inLanguage: 'en',
				publisher: { '@id': `${siteUrl}/#organization` }
			},
			{
				'@type': 'Organization',
				'@id': `${siteUrl}/#organization`,
				name: 'RaagaDex',
				url: siteUrl,
				logo: `${siteUrl}/android-chrome-512x512.png`
			},
			{
				'@type': 'SoftwareApplication',
				name: 'RaagaDex',
				applicationCategory: 'MusicApplication',
				operatingSystem: 'Web',
				offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
				description:
					'Professional web app for Carnatic and Indian classical musicians to manage songs, ragams, practice lists, and student sharing.',
				url: siteUrl
			}
		]
	};

	const jsonLd = JSON.stringify(structuredData).replace(/</g, '\\u003c');

	onMount(() => {
		startAuthListener();
	});
</script>

<svelte:head>
	<title>RaagaDex – Digital Music Repository for Carnatic & Indian Classical Musicians</title>
	<meta
		name="description"
		content="RaagaDex is a modern digital repository for Indian classical musicians to store Carnatic and film songs, manage ragams and thaalams, create song lists, and share learning paths with students securely."
	/>
	<meta
		name="keywords"
		content="RaagaDex, Carnatic music app, Indian classical music, ragam database, thaalam, carnatic songs, music teaching app, classical music repository, musician knowledge system"
	/>
	<meta name="author" content="RaagaDex" />
	<meta name="robots" content="index, follow" />
	<meta name="viewport" content="width=device-width, initial-scale=1" />

	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="RaagaDex" />
	<meta property="og:title" content="RaagaDex – A Modern Knowledge System for Carnatic & Indian Music" />
	<meta
		property="og:description"
		content="Store, organize, and share Carnatic and film songs. RaagaDex helps musicians and teachers preserve compositions, create curated song lists, and guide students effectively."
	/>
	<meta property="og:url" content="https://raagadex.web.app" />
	<meta property="og:image" content="https://raagadex.web.app/og-image.png" />
	<meta property="og:image:alt" content="RaagaDex app interface showing Carnatic song library and ragam details" />

	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="RaagaDex – Indian Classical Music Knowledge Platform" />
	<meta
		name="twitter:description"
		content="A professional app for Carnatic musicians to manage songs, ragams, practice lists, and student sharing."
	/>
	<meta name="twitter:image" content="https://raagadex.web.app/og-image.png" />
	<meta name="twitter:site" content="@raagadex" />

	<meta name="application-name" content="RaagaDex" />
	<meta name="apple-mobile-web-app-title" content="RaagaDex" />
	<meta name="apple-mobile-web-app-capable" content="yes" />
	<meta name="apple-mobile-web-app-status-bar-style" content="default" />

	<meta name="theme-color" content="#f5f3ef" />
	<meta name="background-color" content="#f5f3ef" />

	<meta name="subject" content="Indian Classical Music, Carnatic Music Education, Music Archiving" />
	<meta name="classification" content="Music, Education, Arts" />
	<meta name="language" content="en" />
	<meta name="coverage" content="Worldwide" />

	<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
	<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
	<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" />

	{@html `<script type="application/ld+json">${jsonLd}</script>`}
</svelte:head>

<div class="flex min-h-dvh flex-col bg-background">
	<div class="flex min-h-0 flex-1 flex-col">
		{@render children()}
	</div>
	<footer
		class="shrink-0 border-t border-white/10 bg-background/90 px-4 py-2.5 text-center text-[11px] tracking-wide text-on-surface-variant backdrop-blur-sm"
		aria-label="Application version"
	>
		RaagaDex <span class="tabular-nums opacity-90">v{APP_VERSION}</span>
	</footer>
</div>
