import {
	collection,
	doc,
	getDoc,
	getDocs,
	onSnapshot,
	query,
	setDoc,
	deleteDoc,
	where,
	type Firestore,
	type Unsubscribe
} from 'firebase/firestore';
import type { Song } from '$lib/models/schema';
import { buildSongRecord, validateSongInput, type SongInput } from '$lib/validation/song';
import { recomputeSongAccessGrantsForOwner } from './accessGrants';
import { updateListItemsOrder } from './songLists';
import type { SongList } from '$lib/models/schema';
import { deleteSongAccessGrantDocs } from './accessGrants';

export function subscribeMySongs(
	db: Firestore,
	ownerId: string,
	cb: (songs: Record<string, Song>) => void
): Unsubscribe {
	const q = query(collection(db, 'songs'), where('ownerId', '==', ownerId));
	return onSnapshot(q, (snap) => {
		const out: Record<string, Song> = {};
		for (const d of snap.docs) {
			out[d.id] = d.data() as Song;
		}
		cb(out);
	});
}

export async function getSong(db: Firestore, songId: string): Promise<Song | null> {
	const d = await getDoc(doc(db, 'songs', songId));
	if (!d.exists()) return null;
	return d.data() as Song;
}

export async function setSongDocument(db: Firestore, songId: string, song: Song): Promise<void> {
	await setDoc(doc(db, 'songs', songId), song);
}

export async function createSong(
	db: Firestore,
	ownerId: string,
	input: SongInput
): Promise<string> {
	const v = validateSongInput(input);
	const song = buildSongRecord(ownerId, v);
	const songRef = doc(collection(db, 'songs'));
	await setDoc(songRef, song);
	await recomputeSongAccessGrantsForOwner(db, ownerId);
	return songRef.id;
}

export async function updateSong(
	db: Firestore,
	songId: string,
	ownerId: string,
	input: SongInput,
	existing: Song
): Promise<void> {
	if (existing.ownerId !== ownerId) throw new Error('Forbidden');
	const v = validateSongInput(input, { partial: false });
	const song = buildSongRecord(ownerId, v, existing);
	await setDoc(doc(db, 'songs', songId), song);
	await recomputeSongAccessGrantsForOwner(db, ownerId);
}

export async function deleteSong(db: Firestore, songId: string, ownerId: string): Promise<void> {
	const s = await getSong(db, songId);
	if (!s || s.ownerId !== ownerId) throw new Error('Forbidden');

	const listsSnap = await getDocs(
		query(collection(db, 'songLists'), where('ownerId', '==', ownerId))
	);
	for (const listDoc of listsSnap.docs) {
		const L = listDoc.data() as SongList;
		const items = { ...L.items };
		let changed = false;
		for (const [ik, it] of Object.entries(items)) {
			if (it?.songId === songId) {
				delete items[ik];
				changed = true;
			}
		}
		if (changed) await updateListItemsOrder(db, listDoc.id, ownerId, items);
	}

	await deleteSongAccessGrantDocs(db, songId);
	await deleteDoc(doc(db, 'songs', songId));
	await recomputeSongAccessGrantsForOwner(db, ownerId);
}
