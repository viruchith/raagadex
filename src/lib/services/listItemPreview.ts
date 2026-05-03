import type { Firestore } from 'firebase/firestore';
import { COL } from '$lib/firestore/collections';
import type { CarnaticSong, FilmSong, SongList } from '$lib/models/schema';
import { resolveLookupLabel } from '$lib/services/lookups';

export type ListSongPreviewRow = {
	songKind: 'carnatic' | 'film';
	songId: string;
	songName: string;
	detailLine: string;
	href: string;
};

function orderedListEntries(list: SongList, max: number) {
	return Object.entries(list.items ?? {})
		.map(([itemKey, it]) => ({ itemKey, ...it }))
		.sort((a, b) => {
			const d = a.order - b.order;
			return d !== 0 ? d : a.itemKey.localeCompare(b.itemKey);
		})
		.slice(0, max);
}

/** Rich preview lines for dashboard / cards (lookup labels resolved). */
export async function resolveListSongPreviews(
	db: Firestore,
	list: SongList,
	carnaticLib: Record<string, CarnaticSong>,
	filmLib: Record<string, FilmSong>,
	maxItems = 8
): Promise<ListSongPreviewRow[]> {
	const entries = orderedListEntries(list, maxItems);
	const rows: ListSongPreviewRow[] = [];

	for (const it of entries) {
		const isFilm = it.songKind === 'film';
		if (!isFilm) {
			const song = carnaticLib[it.songId];
			if (!song) {
				rows.push({
					songKind: 'carnatic',
					songId: it.songId,
					songName: '…',
					detailLine: '',
					href: `/carnatic-songs/${it.songId}`
				});
				continue;
			}
			const [ragam, thaalam] = await Promise.all([
				resolveLookupLabel(db, COL.ragams, song.ragamRef),
				resolveLookupLabel(db, COL.thaalams, song.thaalamRef)
			]);
			const detailLine = [ragam, thaalam].filter(Boolean).join(' · ') || '—';
			rows.push({
				songKind: 'carnatic',
				songId: it.songId,
				songName: song.songName,
				detailLine,
				href: `/carnatic-songs/${it.songId}`
			});
		} else {
			const song = filmLib[it.songId];
			if (!song) {
				rows.push({
					songKind: 'film',
					songId: it.songId,
					songName: '…',
					detailLine: '',
					href: `/film-songs/${it.songId}`
				});
				continue;
			}
			const [movie, musicDirector] = await Promise.all([
				resolveLookupLabel(db, COL.movies, song.movieRef),
				resolveLookupLabel(db, COL.musicDirectors, song.musicDirectorRef)
			]);
			const detailLine = [movie, musicDirector].filter(Boolean).join(' · ') || '—';
			rows.push({
				songKind: 'film',
				songId: it.songId,
				songName: song.songName,
				detailLine,
				href: `/film-songs/${it.songId}`
			});
		}
	}

	return rows;
}
