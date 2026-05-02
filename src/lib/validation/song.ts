import type { AccompanimentEntry, Song, SongGenre, SongMedia } from '$lib/models/schema';

const MAX_LEN = {
	title: 500,
	text: 20000,
	line: 500,
	url: 2000,
	name: 200
};

function trim(s: unknown): string {
	return typeof s === 'string' ? s.trim() : '';
}

function optionalString(s: unknown, max: number): string | undefined {
	const t = trim(s);
	if (!t) return undefined;
	if (t.length > max) throw new Error(`Field exceeds ${max} characters`);
	return t;
}

function requiredString(s: unknown, max: number, label: string): string {
	const t = trim(s);
	if (!t) throw new Error(`${label} is required`);
	if (t.length > max) throw new Error(`${label} exceeds ${max} characters`);
	return t;
}

function assertGenre(g: unknown): SongGenre {
	if (g === 'carnatic' || g === 'film') return g;
	throw new Error('Invalid genre');
}

function assertUrl(u: string) {
	try {
		const x = new URL(u);
		if (x.protocol !== 'https:' && x.protocol !== 'http:') throw new Error();
	} catch {
		throw new Error('Invalid reference URL');
	}
}

export function emptySongMedia(): SongMedia {
	return {
		audio: {},
		notation: {},
		textNotation: {},
		references: {}
	};
}

export type SongInput = {
	genre: SongGenre;
	title: string;
	ragam?: string;
	thaalam?: string;
	composer?: string;
	musicDirector?: string;
	movie?: string;
	decade?: string;
	uniqueness?: string;
	notes?: string;
	accompaniment?: Record<string, AccompanimentEntry>;
	media?: Partial<SongMedia>;
};

export function validateSongInput(input: SongInput, opts?: { partial?: boolean }): SongInput {
	const partial = opts?.partial ?? false;
	const genre = assertGenre(input.genre);
	const title = partial
		? optionalString(input.title, MAX_LEN.title) ?? ''
		: requiredString(input.title, MAX_LEN.title, 'Title');
	if (!partial && !title) throw new Error('Title is required');

	const ragam = optionalString(input.ragam, MAX_LEN.line);
	const thaalam = optionalString(input.thaalam, MAX_LEN.line);
	const composer = optionalString(input.composer, MAX_LEN.name);
	const musicDirector = optionalString(input.musicDirector, MAX_LEN.name);
	const movie = optionalString(input.movie, MAX_LEN.name);
	const decade = optionalString(input.decade, 32);
	const uniqueness = optionalString(input.uniqueness, MAX_LEN.text);
	const notes = optionalString(input.notes, MAX_LEN.text);

	if (genre === 'carnatic') {
		if (!partial && !composer) {
			/* composer strongly expected but not blocking for partial edits */
		}
	}
	if (genre === 'film') {
		if (!partial && !movie && !musicDirector) {
			throw new Error('Film entries should include a movie or music director');
		}
	}

	const accompaniment: Record<string, AccompanimentEntry> = {};
	if (input.accompaniment) {
		for (const [k, v] of Object.entries(input.accompaniment)) {
			if (!v || typeof v !== 'object') continue;
			const role = requiredString(v.role, MAX_LEN.line, 'Accompaniment role');
			const artistName = requiredString(v.artistName, MAX_LEN.name, 'Artist name');
			const id = k && k.length < 120 ? k : (crypto.randomUUID?.() ?? `${Date.now()}`);
			accompaniment[id] = { role, artistName };
		}
	}

	return {
		genre,
		title,
		ragam,
		thaalam,
		composer,
		musicDirector,
		movie,
		decade,
		uniqueness,
		notes,
		accompaniment,
		media: input.media
	};
}

export function validateReference(url: string, title?: string) {
	const u = requiredString(url, MAX_LEN.url, 'URL');
	assertUrl(u);
	return {
		url: u,
		title: optionalString(title, MAX_LEN.name),
		sourceType: 'web' as const,
		createdAt: Date.now()
	};
}

export function buildSongRecord(
	ownerId: string,
	validated: SongInput,
	existing?: Song
): Omit<Song, never> {
	const now = Date.now();
	const media: SongMedia = {
		audio: existing?.media?.audio ?? {},
		notation: existing?.media?.notation ?? {},
		textNotation: existing?.media?.textNotation ?? {},
		references: existing?.media?.references ?? {}
	};
	if (validated.media) {
		if (validated.media.audio) media.audio = { ...media.audio, ...validated.media.audio };
		if (validated.media.notation)
			media.notation = { ...media.notation, ...validated.media.notation };
		if (validated.media.textNotation)
			media.textNotation = { ...media.textNotation, ...validated.media.textNotation };
		if (validated.media.references)
			media.references = { ...media.references, ...validated.media.references };
	}
	const acc =
		validated.accompaniment && Object.keys(validated.accompaniment).length > 0
			? validated.accompaniment
			: (existing?.accompaniment ?? {});

	return {
		ownerId,
		genre: validated.genre,
		title: validated.title,
		ragam: validated.ragam,
		thaalam: validated.thaalam,
		composer: validated.composer,
		musicDirector: validated.musicDirector,
		movie: validated.movie,
		decade: validated.decade,
		uniqueness: validated.uniqueness,
		notes: validated.notes,
		createdAt: existing?.createdAt ?? now,
		updatedAt: now,
		media,
		accompaniment: acc
	};
}
