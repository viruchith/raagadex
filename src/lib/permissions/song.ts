import type { CarnaticSong, FilmSong } from '$lib/models/schema';
import type { SongList } from '$lib/models/schema';

export function canEditCarnaticSong(uid: string | undefined, song: CarnaticSong | null): boolean {
	return !!uid && !!song && song.ownerId === uid;
}

export function canEditFilmSong(uid: string | undefined, song: FilmSong | null): boolean {
	return !!uid && !!song && song.ownerId === uid;
}

export function canEditSongList(uid: string | undefined, list: SongList | null): boolean {
	return !!uid && !!list && list.ownerId === uid;
}

export function canReadSongList(uid: string | undefined, list: SongList | null): boolean {
	if (!list) return false;
	if (list.visibility === 'public') return true;
	if (uid && list.ownerId === uid) return true;
	if (uid && list.visibility === 'shared' && list.sharedWith?.[uid]) return true;
	return false;
}
