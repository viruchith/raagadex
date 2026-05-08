import { doc, type DocumentReference, type Firestore } from 'firebase/firestore';

/** Stable id from a Firestore DocumentReference or serialized ref-shaped object. */
export function docRefId(ref: unknown): string | null {
	if (!ref || typeof ref !== 'object') return null;
	const id = (ref as { id?: unknown }).id;
	return typeof id === 'string' && id.length > 0 ? id : null;
}

export function optionalDocRef(
	db: Firestore,
	collectionId: string,
	id: string | null | undefined
): DocumentReference | null {
	if (!id?.trim()) return null;
	return doc(db, collectionId, id.trim());
}
