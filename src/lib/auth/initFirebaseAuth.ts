import { browser } from '$app/environment';
import {
	createUserWithEmailAndPassword,
	GoogleAuthProvider,
	onAuthStateChanged,
	signInWithEmailAndPassword,
	signInWithPopup,
	signOut,
	updateProfile,
	type User
} from 'firebase/auth';
import { getFirebaseAuth, getFirebaseDb } from '$lib/firebase/client';
import { getFirebasePublicConfig } from '$lib/firebase/env';
import { ensureUserProfile } from '$lib/services/profile';
import { authReady, firebaseUser, userProfile } from '$lib/stores/auth';

let unsub: (() => void) | null = null;

export function startAuthListener() {
	if (!browser) return;
	const cfg = getFirebasePublicConfig();
	if (!cfg.isConfigured) {
		authReady.set(true);
		return;
	}
	const auth = getFirebaseAuth();
	const db = getFirebaseDb();
	if (unsub) unsub();
	unsub = onAuthStateChanged(auth, async (u: User | null) => {
		firebaseUser.set(u);
		if (u) {
			try {
				const p = await ensureUserProfile(db, u);
				userProfile.set(p);
			} catch {
				userProfile.set(null);
			}
		} else {
			userProfile.set(null);
		}
		authReady.set(true);
	});
}

export async function signInWithGoogle() {
	const auth = getFirebaseAuth();
	const provider = new GoogleAuthProvider();
	await signInWithPopup(auth, provider);
}

export async function registerWithEmail(email: string, password: string, displayName: string) {
	const auth = getFirebaseAuth();
	const cred = await createUserWithEmailAndPassword(auth, email, password);
	if (displayName) await updateProfile(cred.user, { displayName });
}

export async function signInWithEmail(email: string, password: string) {
	const auth = getFirebaseAuth();
	await signInWithEmailAndPassword(auth, email, password);
}

export async function signOutUser() {
	const auth = getFirebaseAuth();
	await signOut(auth);
}
