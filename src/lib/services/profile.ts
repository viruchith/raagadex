import { doc, getDoc, setDoc, type Firestore } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type { UserProfile } from '$lib/models/schema';

export async function loadUserProfile(db: Firestore, uid: string): Promise<UserProfile | null> {
	const d = await getDoc(doc(db, 'users', uid));
	if (!d.exists()) return null;
	return d.data() as UserProfile;
}

export async function ensureUserProfile(db: Firestore, user: User): Promise<UserProfile> {
	const r = doc(db, 'users', user.uid);
	const snap = await getDoc(r);
	if (snap.exists()) return snap.data() as UserProfile;
	const profile: UserProfile = {
		displayName: user.displayName || user.email?.split('@')[0] || 'Musician',
		email: user.email ?? undefined,
		photoURL: user.photoURL ?? undefined,
		role: 'musician',
		updatedAt: Date.now()
	};
	await setDoc(r, profile);
	return profile;
}

export async function saveUserProfile(db: Firestore, uid: string, patch: Partial<UserProfile>) {
	const cur = await loadUserProfile(db, uid);
	const next: UserProfile = {
		displayName: patch.displayName ?? cur?.displayName ?? 'Musician',
		email: patch.email ?? cur?.email,
		photoURL: patch.photoURL ?? cur?.photoURL,
		role: patch.role ?? cur?.role ?? 'musician',
		updatedAt: Date.now()
	};
	await setDoc(doc(db, 'users', uid), next);
	return next;
}
