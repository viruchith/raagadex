import {
	collection,
	doc,
	getDoc,
	onSnapshot,
	query,
	setDoc,
	deleteDoc,
	where,
	type Firestore,
	type Unsubscribe
} from 'firebase/firestore';
import type { SongList } from '$lib/models/schema';
import {
	buildSongListRecord,
	validateSongListInput,
	type SongListInput
} from '$lib/validation/songList';
import { recomputeSongAccessGrantsForOwner } from './accessGrants';
import { removeListIndexes, syncListIndexes } from './listIndexes';

export function subscribeMySongLists(
	db: Firestore,
	ownerId: string,
	cb: (lists: Record<string, SongList>) => void
): Unsubscribe {
	const q = query(collection(db, 'songLists'), where('ownerId', '==', ownerId));
	return onSnapshot(
		q,
		(snap) => {
			const out: Record<string, SongList> = {};
			for (const d of snap.docs) {
				out[d.id] = d.data() as SongList;
			}
			cb(out);
		},
		(err) => {
			console.warn('[songLists]', err.code, err.message);
			cb({});
		}
	);
}

export function subscribeSharedListIndex(
	db: Firestore,
	uid: string,
	cb: (ids: string[]) => void
): Unsubscribe {
	return onSnapshot(
		collection(db, 'sharedListIndex', uid, 'lists'),
		(snap) => {
			cb(snap.docs.map((d) => d.id));
		},
		(err) => {
			console.warn('[sharedListIndex]', err.code, err.message);
			cb([]);
		}
	);
}

export function subscribePublicListIndex(
	db: Firestore,
	cb: (ids: string[]) => void
): Unsubscribe {
	return onSnapshot(
		collection(db, 'publicListIndex'),
		(snap) => {
			cb(snap.docs.map((d) => d.id));
		},
		(err) => {
			console.warn('[publicListIndex]', err.code, err.message);
			cb([]);
		}
	);
}

export async function getSongList(db: Firestore, listId: string): Promise<SongList | null> {
	const d = await getDoc(doc(db, 'songLists', listId));
	if (!d.exists()) return null;
	return d.data() as SongList;
}

export async function createSongList(
	db: Firestore,
	ownerId: string,
	input: SongListInput
): Promise<string> {
	const v = validateSongListInput(input);
	const list = buildSongListRecord(ownerId, v);
	const listRef = doc(collection(db, 'songLists'));
	await setDoc(listRef, list);
	await syncListIndexes(db, listRef.id, list, null);
	await recomputeSongAccessGrantsForOwner(db, ownerId);
	return listRef.id;
}

export async function updateSongList(
	db: Firestore,
	listId: string,
	ownerId: string,
	input: SongListInput,
	existing: SongList
): Promise<void> {
	if (existing.ownerId !== ownerId) throw new Error('Forbidden');
	const prev = { ...existing };
	const v = validateSongListInput(input);
	const list = buildSongListRecord(ownerId, v, existing);
	await setDoc(doc(db, 'songLists', listId), list);
	await syncListIndexes(db, listId, list, prev);
	await recomputeSongAccessGrantsForOwner(db, ownerId);
}

export async function deleteSongList(db: Firestore, listId: string, ownerId: string) {
	const L = await getSongList(db, listId);
	if (!L || L.ownerId !== ownerId) throw new Error('Forbidden');
	await removeListIndexes(db, listId, ownerId, L);
	await deleteDoc(doc(db, 'songLists', listId));
	await recomputeSongAccessGrantsForOwner(db, ownerId);
}

export async function updateListItemsOrder(
	db: Firestore,
	listId: string,
	ownerId: string,
	items: SongList['items']
) {
	const L = await getSongList(db, listId);
	if (!L || L.ownerId !== ownerId) throw new Error('Forbidden');
	const now = Date.now();
	const next = { ...L, items, updatedAt: now };
	await setDoc(
		doc(db, 'songLists', listId),
		{ items, updatedAt: now, pinned: L.pinned === true },
		{ merge: true }
	);
	await syncListIndexes(db, listId, next, L);
	await recomputeSongAccessGrantsForOwner(db, ownerId);
}
