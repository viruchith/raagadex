import {
	collection,
	deleteDoc,
	doc,
	getDoc,
	getDocs,
	onSnapshot,
	orderBy,
	query,
	setDoc,
	where,
	limit,
	startAt,
	endAt,
	type Firestore,
	type Unsubscribe
} from 'firebase/firestore';
import { COL, type LookupCollection } from '$lib/firestore/collections';
import { docRefId } from '$lib/firestore/docRefs';
import type {
	Actor,
	Composer,
	Mood,
	Movie,
	MusicDirector,
	Ragam,
	SongType,
	Teacher,
	Thaalam
} from '$lib/models/schema';

/** Field used for search-as-you-type ordering */
export const LOOKUP_SEARCH_FIELD: Record<LookupCollection, string> = {
	ragams: 'name',
	thaalams: 'name',
	composers: 'name',
	songTypes: 'categoryName',
	teachers: 'name',
	movies: 'title',
	musicDirectors: 'name',
	actors: 'name',
	moods: 'moodName'
};

export type LookupDoc =
	| Ragam
	| Thaalam
	| Composer
	| SongType
	| Teacher
	| Movie
	| MusicDirector
	| Actor
	| Mood;

export function subscribeLookupDocs(
	db: Firestore,
	col: LookupCollection,
	ownerId: string,
	cb: (rows: Array<{ id: string; data: LookupDoc }>) => void
): Unsubscribe {
	const field = LOOKUP_SEARCH_FIELD[col];
	const q = query(
		collection(db, col),
		where('ownerId', '==', ownerId),
		orderBy(field),
		limit(500)
	);
	return onSnapshot(
		q,
		(snap) => {
			cb(snap.docs.map((d) => ({ id: d.id, data: d.data() as LookupDoc })));
		},
		(err) => {
			console.warn('[lookups]', col, err.code, err.message);
			cb([]);
		}
	);
}

export async function searchLookupPrefix(
	db: Firestore,
	col: LookupCollection,
	ownerId: string,
	prefix: string,
	max = 30
) {
	const field = LOOKUP_SEARCH_FIELD[col];
	const p = prefix.trim();
	const colRef = collection(db, col);
	const q = p
		? query(
				colRef,
				where('ownerId', '==', ownerId),
				orderBy(field),
				startAt(p),
				endAt(`${p}\uf8ff`),
				limit(max)
			)
		: query(colRef, where('ownerId', '==', ownerId), orderBy(field), limit(max));
	const snap = await getDocs(q);
	return snap.docs.map((d) => ({ id: d.id, data: d.data() as LookupDoc }));
}

export async function getLookupDoc(
	db: Firestore,
	col: LookupCollection,
	id: string
): Promise<{ id: string; data: LookupDoc } | null> {
	const d = await getDoc(doc(db, col, id));
	if (!d.exists()) return null;
	return { id: d.id, data: d.data() as LookupDoc };
}

/** Short label for UI (song detail, previews). */
export function lookupDocLabel(col: LookupCollection, data: LookupDoc): string {
	switch (col) {
		case COL.ragams:
			return (data as Ragam).name || '—';
		case COL.thaalams:
			return (data as Thaalam).name || '—';
		case COL.composers:
			return (data as Composer).name || '—';
		case COL.songTypes:
			return (data as SongType).name || (data as SongType).categoryName || '—';
		case COL.teachers:
			return (data as Teacher).name || '—';
		case COL.movies:
			return (data as Movie).title || '—';
		case COL.musicDirectors:
			return (data as MusicDirector).name || '—';
		case COL.actors:
			return (data as Actor).name || '—';
		case COL.moods:
			return (data as Mood).name || (data as Mood).moodName || '—';
		default:
			return '—';
	}
}

export async function resolveLookupLabel(
	db: Firestore,
	col: LookupCollection,
	ref: unknown
): Promise<string | null> {
	const id = docRefId(ref);
	if (!id) return null;
	const row = await getLookupDoc(db, col, id);
	if (!row) return null;
	return lookupDocLabel(col, row.data);
}

export async function deleteLookupDoc(db: Firestore, col: LookupCollection, id: string) {
	await deleteDoc(doc(db, col, id));
}

function cleanUndefined<T extends Record<string, unknown>>(obj: T): T {
	const out = {} as T;
	for (const [key, value] of Object.entries(obj)) {
		if (value !== undefined) {
			(out as Record<string, unknown>)[key] = value;
		}
	}
	return out;
}

export async function saveRagam(db: Firestore, ownerId: string, id: string | null, data: Omit<Ragam, 'ownerId' | 'createdAt' | 'updatedAt'> & { createdAt?: number }) {
	const now = Date.now();
	const ref = id ? doc(db, 'ragams', id) : doc(collection(db, 'ragams'));
	const payload = cleanUndefined({
		ownerId,
		name: data.name,
		description: data.description,
		details: data.details,
		createdAt: data.createdAt ?? now,
		updatedAt: now
	});
	await setDoc(ref, payload);
	return ref.id;
}

export async function saveThaalam(
	db: Firestore,
	ownerId: string,
	id: string | null,
	data: Omit<Thaalam, 'ownerId' | 'createdAt' | 'updatedAt'> & { createdAt?: number }
) {
	const now = Date.now();
	const ref = id ? doc(db, 'thaalams', id) : doc(collection(db, 'thaalams'));
	await setDoc(ref, cleanUndefined({
		ownerId,
		name: data.name,
		description: data.description,
		beats: data.beats,
		createdAt: data.createdAt ?? now,
		updatedAt: now
	}) satisfies Thaalam);
	return ref.id;
}

export async function saveComposer(
	db: Firestore,
	ownerId: string,
	id: string | null,
	data: Omit<Composer, 'ownerId' | 'createdAt' | 'updatedAt'> & { createdAt?: number }
) {
	const now = Date.now();
	const ref = id ? doc(db, 'composers', id) : doc(collection(db, 'composers'));
	await setDoc(ref, cleanUndefined({
		ownerId,
		name: data.name,
		description: data.description,
		bio: data.bio,
		createdAt: data.createdAt ?? now,
		updatedAt: now
	}) satisfies Composer);
	return ref.id;
}

export async function saveSongType(
	db: Firestore,
	ownerId: string,
	id: string | null,
	data: Omit<SongType, 'ownerId' | 'createdAt' | 'updatedAt'> & { createdAt?: number }
) {
	const now = Date.now();
	const ref = id ? doc(db, 'songTypes', id) : doc(collection(db, 'songTypes'));
	await setDoc(ref, cleanUndefined({
		ownerId,
		name: data.name,
		description: data.description,
		categoryName: data.name,
		createdAt: data.createdAt ?? now,
		updatedAt: now
	}) satisfies SongType);
	return ref.id;
}

export async function saveTeacher(
	db: Firestore,
	ownerId: string,
	id: string | null,
	data: Omit<Teacher, 'ownerId' | 'createdAt' | 'updatedAt'> & { createdAt?: number }
) {
	const now = Date.now();
	const ref = id ? doc(db, 'teachers', id) : doc(collection(db, 'teachers'));
	await setDoc(ref, cleanUndefined({
		ownerId,
		name: data.name,
		description: data.description,
		createdAt: data.createdAt ?? now,
		updatedAt: now
	}) satisfies Teacher);
	return ref.id;
}

export async function saveMusicDirector(
	db: Firestore,
	ownerId: string,
	id: string | null,
	data: Omit<MusicDirector, 'ownerId' | 'createdAt' | 'updatedAt'> & { createdAt?: number }
) {
	const now = Date.now();
	const ref = id ? doc(db, 'musicDirectors', id) : doc(collection(db, 'musicDirectors'));
	await setDoc(ref, cleanUndefined({
		ownerId,
		name: data.name,
		description: data.description,
		createdAt: data.createdAt ?? now,
		updatedAt: now
	}) satisfies MusicDirector);
	return ref.id;
}

export async function saveActor(
	db: Firestore,
	ownerId: string,
	id: string | null,
	data: Omit<Actor, 'ownerId' | 'createdAt' | 'updatedAt'> & { createdAt?: number }
) {
	const now = Date.now();
	const ref = id ? doc(db, 'actors', id) : doc(collection(db, 'actors'));
	await setDoc(ref, cleanUndefined({
		ownerId,
		name: data.name,
		description: data.description,
		createdAt: data.createdAt ?? now,
		updatedAt: now
	}) satisfies Actor);
	return ref.id;
}

export async function saveMood(
	db: Firestore,
	ownerId: string,
	id: string | null,
	data: Omit<Mood, 'ownerId' | 'createdAt' | 'updatedAt'> & { createdAt?: number }
) {
	const now = Date.now();
	const ref = id ? doc(db, 'moods', id) : doc(collection(db, 'moods'));
	await setDoc(ref, cleanUndefined({
		ownerId,
		name: data.name,
		description: data.description,
		moodName: data.name,
		createdAt: data.createdAt ?? now,
		updatedAt: now
	}) satisfies Mood);
	return ref.id;
}

export async function saveMovie(
	db: Firestore,
	ownerId: string,
	id: string | null,
	data: Omit<Movie, 'ownerId' | 'createdAt' | 'updatedAt'> & { createdAt?: number }
) {
	const now = Date.now();
	const ref = id ? doc(db, 'movies', id) : doc(collection(db, 'movies'));
	await setDoc(ref, cleanUndefined({
		ownerId,
		title: data.title,
		description: data.description,
		musicDirectorRef: data.musicDirectorRef ?? null,
		actorRefs: data.actorRefs ?? [],
		createdAt: data.createdAt ?? now,
		updatedAt: now
	}) satisfies Movie);
	return ref.id;
}

/** Display label for a lookup row */
export function lookupDisplayLabel(col: LookupCollection, data: LookupDoc): string {
	switch (col) {
		case 'ragams':
			return (data as Ragam).name;
		case 'thaalams':
			return (data as Thaalam).name;
		case 'composers':
			return (data as Composer).name;
		case 'songTypes':
			return (data as SongType).name || (data as SongType).categoryName || '—';
		case 'teachers':
			return (data as Teacher).name || '—';
		case 'movies':
			return (data as Movie).title;
		case 'musicDirectors':
			return (data as MusicDirector).name;
		case 'actors':
			return (data as Actor).name;
		case 'moods':
			return (data as Mood).name || (data as Mood).moodName || '—';
	}
}

export async function createLookupQuick(
	db: Firestore,
	col: LookupCollection,
	ownerId: string,
	nameOrTitle: string,
	description?: string
) {
	const value = nameOrTitle.trim();
	if (!value) throw new Error('Name is required');
	const desc = description?.trim() || undefined;
	switch (col) {
		case COL.ragams:
			return saveRagam(db, ownerId, null, { name: value, description: desc });
		case COL.thaalams:
			return saveThaalam(db, ownerId, null, { name: value, description: desc });
		case COL.composers:
			return saveComposer(db, ownerId, null, { name: value, description: desc });
		case COL.songTypes:
			return saveSongType(db, ownerId, null, { name: value, description: desc });
		case COL.teachers:
			return saveTeacher(db, ownerId, null, { name: value, description: desc });
		case COL.movies:
			return saveMovie(db, ownerId, null, { title: value, description: desc });
		case COL.musicDirectors:
			return saveMusicDirector(db, ownerId, null, { name: value, description: desc });
		case COL.actors:
			return saveActor(db, ownerId, null, { name: value, description: desc });
		case COL.moods:
			return saveMood(db, ownerId, null, { name: value, description: desc });
	}
}
