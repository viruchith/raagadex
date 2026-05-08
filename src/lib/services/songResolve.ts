import type { Firestore } from 'firebase/firestore';
import type { CarnaticSong, FilmSong } from '$lib/models/schema';
import type { SongListItemKind } from '$lib/models/schema';
import { getCarnaticSong } from './carnaticSongs';
import { getFilmSong } from './filmSongs';

export type ResolvedSong =
	| { kind: 'carnatic'; id: string; song: CarnaticSong }
	| { kind: 'film'; id: string; song: FilmSong };

/** Resolve a list item; supports legacy items missing `songKind`. */
export async function resolveListSongItem(
	db: Firestore,
	item: { songKind?: string; songId?: string }
): Promise<ResolvedSong | null> {
	if (!item.songId) return null;
	if (item.songKind === 'carnatic') {
		const song = await getCarnaticSong(db, item.songId);
		if (!song) return null;
		return { kind: 'carnatic', id: item.songId, song };
	}
	if (item.songKind === 'film') {
		const song = await getFilmSong(db, item.songId);
		if (!song) return null;
		return { kind: 'film', id: item.songId, song };
	}
	const c = await getCarnaticSong(db, item.songId);
	if (c) return { kind: 'carnatic', id: item.songId, song: c };
	const f = await getFilmSong(db, item.songId);
	if (f) return { kind: 'film', id: item.songId, song: f };
	return null;
}

export async function getSongByKind(
	db: Firestore,
	kind: SongListItemKind,
	id: string
): Promise<ResolvedSong | null> {
	if (kind === 'carnatic') {
		const song = await getCarnaticSong(db, id);
		if (!song) return null;
		return { kind: 'carnatic', id, song };
	}
	const song = await getFilmSong(db, id);
	if (!song) return null;
	return { kind: 'film', id, song };
}

export function songDisplayName(r: ResolvedSong): string {
	if (r.kind === 'carnatic') return r.song.songName;
	return r.song.songName;
}
