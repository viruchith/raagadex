import {
	doc,
	setDoc,
	deleteDoc,
	writeBatch,
	type Firestore
} from 'firebase/firestore';
import type { SongList } from '$lib/models/schema';

const indexMeta = (list: SongList) => ({
	title: list.title,
	visibility: list.visibility,
	updatedAt: list.updatedAt
});

const sharedMeta = (list: SongList, owner: string) => ({
	ownerId: owner,
	title: list.title,
	updatedAt: list.updatedAt
});

const publicMeta = (list: SongList, owner: string) => ({
	ownerId: owner,
	title: list.title,
	updatedAt: list.updatedAt
});

/**
 * Denormalized indexes for list discovery under Firestore security rules.
 */
export async function syncListIndexes(
	db: Firestore,
	listId: string,
	list: SongList,
	prev?: SongList | null
) {
	const owner = list.ownerId;
	const batch = writeBatch(db);

	batch.set(doc(db, 'userListIndex', owner, 'lists', listId), indexMeta(list));

	const prevShared =
		prev?.visibility === 'shared' && prev.sharedWith
			? Object.keys(prev.sharedWith).filter((k) => prev.sharedWith[k])
			: [];
	const nextShared =
		list.visibility === 'shared' && list.sharedWith
			? Object.keys(list.sharedWith).filter((k) => list.sharedWith[k])
			: [];

	if (list.visibility !== 'shared') {
		for (const uid of prevShared) {
			batch.delete(doc(db, 'sharedListIndex', uid, 'lists', listId));
		}
	} else {
		for (const uid of prevShared) {
			if (!nextShared.includes(uid)) {
				batch.delete(doc(db, 'sharedListIndex', uid, 'lists', listId));
			}
		}
		for (const uid of nextShared) {
			batch.set(doc(db, 'sharedListIndex', uid, 'lists', listId), sharedMeta(list, owner));
		}
	}

	if (list.visibility === 'public') {
		batch.set(doc(db, 'publicListIndex', listId), publicMeta(list, owner));
	} else {
		batch.delete(doc(db, 'publicListIndex', listId));
	}

	await batch.commit();
}

export async function removeListIndexes(
	db: Firestore,
	listId: string,
	ownerId: string,
	prev: SongList
) {
	const batch = writeBatch(db);
	batch.delete(doc(db, 'userListIndex', ownerId, 'lists', listId));
	batch.delete(doc(db, 'publicListIndex', listId));
	if (prev.visibility === 'shared' && prev.sharedWith) {
		for (const uid of Object.keys(prev.sharedWith)) {
			if (prev.sharedWith[uid]) {
				batch.delete(doc(db, 'sharedListIndex', uid, 'lists', listId));
			}
		}
	}
	await batch.commit();
}
