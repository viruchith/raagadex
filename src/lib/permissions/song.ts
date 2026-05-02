import type { Song } from '$lib/models/schema';
import type { SongList } from '$lib/models/schema';

export function canEditSong(uid: string | undefined, song: Song | null): boolean {
	return !!uid && !!song && song.ownerId === uid;
}

export function canReadSong(
	uid: string | undefined,
	song: Song | null,
	opts?: { isPublicGrant?: boolean }
): boolean {
	if (!song) return false;
	if (uid && song.ownerId === uid) return true;
	if (opts?.isPublicGrant) return true;
	return !!uid;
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
