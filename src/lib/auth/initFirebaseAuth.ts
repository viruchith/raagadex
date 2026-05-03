import { browser } from '$app/environment';
import {
	createUserWithEmailAndPassword,
	getRedirectResult,
	GoogleAuthProvider,
	onAuthStateChanged,
	signInWithEmailAndPassword,
	signInWithRedirect,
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

	// Finish Google OAuth redirect before attaching auth listener (avoids popup + COOP / window.close issues).
	void getRedirectResult(auth)
		.catch(() => {
			/* no pending redirect */
		})
		.finally(() => {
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
		});
}

/** Uses full-page redirect so hosting COOP headers cannot block OAuth popup teardown (`window.close`). */
export async function signInWithGoogle() {
	const auth = getFirebaseAuth();
	const provider = new GoogleAuthProvider();
	await signInWithRedirect(auth, provider);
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
