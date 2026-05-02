import {
	collection,
	doc,
	getDocs,
	query,
	setDoc,
	where,
	writeBatch,
	type Firestore
} from 'firebase/firestore';

const GRANTED = { granted: true as const };

export async function deleteSongAccessGrantDocs(db: Firestore, songId: string): Promise<void> {
	const snap = await getDocs(collection(db, 'songAccessGrants', songId, 'principals'));
	if (snap.empty) return;
	const batch = writeBatch(db);
	for (const d of snap.docs) {
		batch.delete(d.ref);
	}
	await batch.commit();
}

/**
 * Recomputes songAccessGrants for every song owned by `ownerId`, based on that
 * owner's song lists (public + shared). Must run after list mutations so rules
 * align with list visibility.
 */
export async function recomputeSongAccessGrantsForOwner(
	db: Firestore,
	ownerId: string
): Promise<void> {
	const listsSnap = await getDocs(
		query(collection(db, 'songLists'), where('ownerId', '==', ownerId))
	);
	const songsSnap = await getDocs(
		query(collection(db, 'songs'), where('ownerId', '==', ownerId))
	);

	const ownedSongIds = new Set<string>();
	for (const c of songsSnap.docs) {
		ownedSongIds.add(c.id);
	}

	const grants = new Map<string, Set<string>>();

	function ensure(songId: string, principal: string) {
		if (!ownedSongIds.has(songId)) return;
		if (!grants.has(songId)) grants.set(songId, new Set());
		grants.get(songId)!.add(principal);
	}

	for (const listDoc of listsSnap.docs) {
		const list = listDoc.data() as {
			items?: Record<string, { songId?: string }>;
			visibility?: string;
			sharedWith?: Record<string, boolean>;
		};
		if (!list?.items) continue;
		const itemSongIds = Object.values(list.items)
			.map((i) => i?.songId)
			.filter((x): x is string => typeof x === 'string' && x.length > 0);

		if (list.visibility === 'public') {
			for (const sid of itemSongIds) ensure(sid, '__public__');
		}
		if (list.visibility === 'shared' && list.sharedWith) {
			for (const [uid, ok] of Object.entries(list.sharedWith)) {
				if (!ok) continue;
				for (const sid of itemSongIds) ensure(sid, uid);
			}
		}
	}

	let batch = writeBatch(db);
	let ops = 0;

	async function flush() {
		if (ops === 0) return;
		await batch.commit();
		batch = writeBatch(db);
		ops = 0;
	}

	for (const sid of ownedSongIds) {
		const want = grants.get(sid) ?? new Set<string>();
		const curSnap = await getDocs(collection(db, 'songAccessGrants', sid, 'principals'));
		const cur = new Set<string>();
		for (const d of curSnap.docs) {
			const data = d.data() as { granted?: boolean };
			if (data.granted === true) cur.add(d.id);
		}
		for (const p of cur) {
			if (!want.has(p)) {
				batch.delete(doc(db, 'songAccessGrants', sid, 'principals', p));
				ops++;
				if (ops >= 450) await flush();
			}
		}
		for (const p of want) {
			if (!cur.has(p)) {
				batch.set(doc(db, 'songAccessGrants', sid, 'principals', p), GRANTED);
				ops++;
				if (ops >= 450) await flush();
			}
		}
	}

	await flush();
}
