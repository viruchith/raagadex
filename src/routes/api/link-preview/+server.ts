import type { RequestHandler } from '@sveltejs/kit';

const UA =
	'Mozilla/5.0 (compatible; RaagaDexBot/1.0; +https://localhost) AppleWebKit/537.36 (KHTML, like Gecko)';

function meta(html: string, prop: 'og:title' | 'og:image' | 'twitter:title' | 'twitter:image'): string | undefined {
	const re = new RegExp(
		`<meta[^>]+property=["']${prop}["'][^>]+content=["']([^"']+)["'][^>]*>`,
		'i'
	);
	const m = html.match(re);
	if (m?.[1]) return m[1];
	const re2 = new RegExp(
		`<meta[^>]+content=["']([^"']+)["'][^>]+property=["']${prop}["'][^>]*>`,
		'i'
	);
	return html.match(re2)?.[1];
}

function titleTag(html: string): string | undefined {
	const m = html.match(/<title[^>]*>([^<]*)<\/title>/i);
	return m?.[1]?.trim();
}

export const GET: RequestHandler = async ({ url }) => {
	const raw = url.searchParams.get('url');
	if (!raw) return new Response(JSON.stringify({ error: 'missing url' }), { status: 400 });

	let parsed: URL;
	try {
		parsed = new URL(raw);
	} catch {
		return new Response(JSON.stringify({ error: 'invalid url' }), { status: 400 });
	}
	if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
		return new Response(JSON.stringify({ error: 'invalid protocol' }), { status: 400 });
	}
	const host = parsed.hostname;
	if (host === 'localhost' || host.endsWith('.local') || /^(\d{1,3}\.){3}\d{1,3}$/.test(host)) {
		return new Response(JSON.stringify({ url: raw }), { status: 200, headers: { 'Content-Type': 'application/json' } });
	}

	try {
		const ctrl = new AbortController();
		const t = setTimeout(() => ctrl.abort(), 8000);
		const res = await fetch(parsed.toString(), {
			headers: { 'User-Agent': UA, Accept: 'text/html' },
			signal: ctrl.signal,
			redirect: 'follow'
		});
		clearTimeout(t);
		if (!res.ok) {
			return new Response(JSON.stringify({ url: raw }), { status: 200, headers: { 'Content-Type': 'application/json' } });
		}
		const html = await res.text();
		const title =
			meta(html, 'og:title') ??
			meta(html, 'twitter:title') ??
			titleTag(html);
		let image = meta(html, 'og:image') ?? meta(html, 'twitter:image');
		if (image && image.startsWith('//')) image = `${parsed.protocol}${image}`;
		else if (image && image.startsWith('/')) image = `${parsed.origin}${image}`;

		return new Response(JSON.stringify({ url: raw, title, image }), {
			status: 200,
			headers: { 'Content-Type': 'application/json' }
		});
	} catch {
		return new Response(JSON.stringify({ url: raw }), { status: 200, headers: { 'Content-Type': 'application/json' } });
	}
};
