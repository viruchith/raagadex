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
import type { CarnaticSong } from '$lib/models/schema';
import { deleteCarnaticSongGrantDocs, recomputeSongAccessGrantsForOwner } from './accessGrants';
import { updateListItemsOrder } from './songLists';
import type { SongList } from '$lib/models/schema';

export function subscribeMyCarnaticSongs(
	db: Firestore,
	ownerId: string,
	cb: (songs: Record<string, CarnaticSong>) => void
): Unsubscribe {
	const q = query(collection(db, COL.carnaticSongs), where('ownerId', '==', ownerId));
	return onSnapshot(
		q,
		(snap) => {
			const out: Record<string, CarnaticSong> = {};
			for (const d of snap.docs) out[d.id] = d.data() as CarnaticSong;
			cb(out);
		},
		(err) => {
			console.warn('[carnaticSongs]', err.code, err.message);
			cb({});
		}
	);
}

export async function getCarnaticSong(db: Firestore, id: string): Promise<CarnaticSong | null> {
	const d = await getDoc(doc(db, COL.carnaticSongs, id));
	if (!d.exists()) return null;
	return d.data() as CarnaticSong;
}

export async function setCarnaticSongDocument(db: Firestore, id: string, song: CarnaticSong): Promise<void> {
	await setDoc(doc(db, COL.carnaticSongs, id), song);
}

export async function createCarnaticSong(db: Firestore, ownerId: string, song: CarnaticSong): Promise<string> {
	const ref = doc(collection(db, COL.carnaticSongs));
	await setDoc(ref, song);
	await recomputeSongAccessGrantsForOwner(db, ownerId);
	return ref.id;
}

export async function updateCarnaticSong(db: Firestore, id: string, ownerId: string, song: CarnaticSong): Promise<void> {
	const cur = await getCarnaticSong(db, id);
	if (!cur || cur.ownerId !== ownerId) throw new Error('Forbidden');
	await setDoc(doc(db, COL.carnaticSongs, id), song);
	await recomputeSongAccessGrantsForOwner(db, ownerId);
}

export async function deleteCarnaticSong(db: Firestore, id: string, ownerId: string): Promise<void> {
	const s = await getCarnaticSong(db, id);
	if (!s || s.ownerId !== ownerId) throw new Error('Forbidden');

	const listsSnap = await getDocs(query(collection(db, COL.songLists), where('ownerId', '==', ownerId)));
	for (const listDoc of listsSnap.docs) {
		const L = listDoc.data() as SongList;
		const items = { ...L.items };
		let changed = false;
		for (const [ik, it] of Object.entries(items)) {
			if (it?.songKind === 'carnatic' && it?.songId === id) {
				delete items[ik];
				changed = true;
			}
		}
		if (changed) await updateListItemsOrder(db, listDoc.id, ownerId, items);
	}

	await deleteCarnaticSongGrantDocs(db, id);
	await deleteDoc(doc(db, COL.carnaticSongs, id));
	await recomputeSongAccessGrantsForOwner(db, ownerId);
}
