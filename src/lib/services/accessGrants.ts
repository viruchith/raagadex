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
import { COL } from '$lib/firestore/collections';

const GRANTED = { granted: true as const };

const GRANT_CARNATIC = 'carnaticSongGrants';
const GRANT_FILM = 'filmSongGrants';

export async function deleteCarnaticSongGrantDocs(db: Firestore, songId: string): Promise<void> {
	const snap = await getDocs(collection(db, GRANT_CARNATIC, songId, 'principals'));
	if (snap.empty) return;
	const batch = writeBatch(db);
	for (const d of snap.docs) batch.delete(d.ref);
	await batch.commit();
}

export async function deleteFilmSongGrantDocs(db: Firestore, songId: string): Promise<void> {
	const snap = await getDocs(collection(db, GRANT_FILM, songId, 'principals'));
	if (snap.empty) return;
	const batch = writeBatch(db);
	for (const d of snap.docs) batch.delete(d.ref);
	await batch.commit();
}

/**
 * Recomputes access grants for all carnatic + film songs owned by ownerId from songLists.
 */
export async function recomputeSongAccessGrantsForOwner(db: Firestore, ownerId: string): Promise<void> {
	const listsSnap = await getDocs(
		query(collection(db, COL.songLists), where('ownerId', '==', ownerId))
	);
	const carnSnap = await getDocs(
		query(collection(db, COL.carnaticSongs), where('ownerId', '==', ownerId))
	);
	const filmSnap = await getDocs(query(collection(db, COL.filmSongs), where('ownerId', '==', ownerId)));

	const ownedCarnatic = new Set<string>();
	for (const d of carnSnap.docs) ownedCarnatic.add(d.id);
	const ownedFilm = new Set<string>();
	for (const d of filmSnap.docs) ownedFilm.add(d.id);

	const grantsCarnatic = new Map<string, Set<string>>();
	const grantsFilm = new Map<string, Set<string>>();

	function ensureCarn(songId: string, principal: string) {
		if (!ownedCarnatic.has(songId)) return;
		if (!grantsCarnatic.has(songId)) grantsCarnatic.set(songId, new Set());
		grantsCarnatic.get(songId)!.add(principal);
	}
	function ensureFilm(songId: string, principal: string) {
		if (!ownedFilm.has(songId)) return;
		if (!grantsFilm.has(songId)) grantsFilm.set(songId, new Set());
		grantsFilm.get(songId)!.add(principal);
	}

	for (const listDoc of listsSnap.docs) {
		const list = listDoc.data() as {
			items?: Record<string, { songKind?: string; songId?: string }>;
			visibility?: string;
			sharedWith?: Record<string, boolean>;
		};
		if (!list?.items) continue;
		const entries = Object.values(list.items).filter(
			(i): i is { songKind: 'carnatic' | 'film'; songId: string } =>
				(i?.songKind === 'carnatic' || i?.songKind === 'film') &&
				typeof i?.songId === 'string' &&
				i.songId.length > 0
		);

		if (list.visibility === 'public') {
			for (const e of entries) {
				if (e.songKind === 'carnatic') ensureCarn(e.songId, '__public__');
				else ensureFilm(e.songId, '__public__');
			}
		}
		if (list.visibility === 'shared' && list.sharedWith) {
			for (const [uid, ok] of Object.entries(list.sharedWith)) {
				if (!ok) continue;
				for (const e of entries) {
					if (e.songKind === 'carnatic') ensureCarn(e.songId, uid);
					else ensureFilm(e.songId, uid);
				}
			}
		}
	}

	async function syncBucket(
		bucket: typeof GRANT_CARNATIC | typeof GRANT_FILM,
		owned: Set<string>,
		grants: Map<string, Set<string>>
	) {
		let batch = writeBatch(db);
		let ops = 0;
		async function flush() {
			if (ops === 0) return;
			await batch.commit();
			batch = writeBatch(db);
			ops = 0;
		}

		for (const sid of owned) {
			const want = grants.get(sid) ?? new Set<string>();
			const curSnap = await getDocs(collection(db, bucket, sid, 'principals'));
			const cur = new Set<string>();
			for (const d of curSnap.docs) {
				const data = d.data() as { granted?: boolean };
				if (data.granted === true) cur.add(d.id);
			}
			for (const p of cur) {
				if (!want.has(p)) {
					batch.delete(doc(db, bucket, sid, 'principals', p));
					ops++;
					if (ops >= 450) await flush();
				}
			}
			for (const p of want) {
				if (!cur.has(p)) {
					batch.set(doc(db, bucket, sid, 'principals', p), GRANTED);
					ops++;
					if (ops >= 450) await flush();
				}
			}
		}
		await flush();
	}

	await syncBucket(GRANT_CARNATIC, ownedCarnatic, grantsCarnatic);
	await syncBucket(GRANT_FILM, ownedFilm, grantsFilm);
}
