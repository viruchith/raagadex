import {
	collection,
	deleteDoc,
	doc,
	getDoc,
	getDocs,
	onSnapshot,
	query,
	setDoc,
	where,
	type Firestore,
	type Unsubscribe
} from 'firebase/firestore';
import { COL } from '$lib/firestore/collections';
import type { FilmSong } from '$lib/models/schema';
import { deleteFilmSongGrantDocs, recomputeSongAccessGrantsForOwner } from './accessGrants';
import { updateListItemsOrder } from './songLists';
import type { SongList } from '$lib/models/schema';

export function subscribeMyFilmSongs(
	db: Firestore,
	ownerId: string,
	cb: (songs: Record<string, FilmSong>) => void
): Unsubscribe {
	const q = query(collection(db, COL.filmSongs), where('ownerId', '==', ownerId));
	return onSnapshot(
		q,
		(snap) => {
			const out: Record<string, FilmSong> = {};
			for (const d of snap.docs) out[d.id] = d.data() as FilmSong;
			cb(out);
		},
		(err) => {
			console.warn('[filmSongs]', err.code, err.message);
			cb({});
		}
	);
}

export async function getFilmSong(db: Firestore, id: string): Promise<FilmSong | null> {
	const d = await getDoc(doc(db, COL.filmSongs, id));
	if (!d.exists()) return null;
	return d.data() as FilmSong;
}

export async function setFilmSongDocument(db: Firestore, id: string, song: FilmSong): Promise<void> {
	await setDoc(doc(db, COL.filmSongs, id), song);
}

export async function createFilmSong(db: Firestore, ownerId: string, song: FilmSong): Promise<string> {
	const ref = doc(collection(db, COL.filmSongs));
	await setDoc(ref, song);
	await recomputeSongAccessGrantsForOwner(db, ownerId);
	return ref.id;
}

export async function updateFilmSong(db: Firestore, id: string, ownerId: string, song: FilmSong): Promise<void> {
	const cur = await getFilmSong(db, id);
	if (!cur || cur.ownerId !== ownerId) throw new Error('Forbidden');
	await setDoc(doc(db, COL.filmSongs, id), song);
	await recomputeSongAccessGrantsForOwner(db, ownerId);
}

export async function deleteFilmSong(db: Firestore, id: string, ownerId: string): Promise<void> {
	const s = await getFilmSong(db, id);
	if (!s || s.ownerId !== ownerId) throw new Error('Forbidden');

	const listsSnap = await getDocs(query(collection(db, COL.songLists), where('ownerId', '==', ownerId)));
	for (const listDoc of listsSnap.docs) {
		const L = listDoc.data() as SongList;
		const items = { ...L.items };
		let changed = false;
		for (const [ik, it] of Object.entries(items)) {
			if (it?.songKind === 'film' && it?.songId === id) {
				delete items[ik];
				changed = true;
			}
		}
		if (changed) await updateListItemsOrder(db, listDoc.id, ownerId, items);
	}

	await deleteFilmSongGrantDocs(db, id);
	await deleteDoc(doc(db, COL.filmSongs, id));
	await recomputeSongAccessGrantsForOwner(db, ownerId);
}
