import { browser } from '$app/environment';
import {
	createUserWithEmailAndPassword,
	getRedirectResult,
	GoogleAuthProvider,
	onAuthStateChanged,
	signInWithEmailAndPassword,
	signInWithPopup,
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

	// Complete redirect OAuth before subscribing — avoids a race where `onAuthStateChanged` runs
	// before redirect state is applied (seen as “stuck on login” on static hosting).
	void (async () => {
		try {
			await getRedirectResult(auth);
		} catch (e) {
			console.warn('[auth] getRedirectResult', e);
		}

		// Keep auth readiness synchronous with the Firebase user — do not await Firestore here.
		// Otherwise `(app)` can see `authReady` before `firebaseUser` is committed, or stay “signed out”
		// while `ensureUserProfile` runs / fails, which triggers `/login` redirects on Hosting.
		unsub = onAuthStateChanged(auth, (u: User | null) => {
			firebaseUser.set(u);
			authReady.set(true);

			void (async () => {
				if (u) {
					try {
						userProfile.set(await ensureUserProfile(db, u));
					} catch {
						userProfile.set(null);
					}
				} else {
					userProfile.set(null);
				}
			})();
		});
	})();
}

/** Popup sign-in (default); fall back to full-page redirect if the popup is blocked. Do not send Cross-Origin-Opener-Policy from this app — it breaks Firebase’s popup `window.close()`. */
export async function signInWithGoogle() {
	const auth = getFirebaseAuth();
	const provider = new GoogleAuthProvider();
	try {
		await signInWithPopup(auth, provider);
	} catch (e: unknown) {
		const code = e && typeof e === 'object' && 'code' in e ? String((e as { code: string }).code) : '';
		if (code === 'auth/popup-blocked') {
			await signInWithRedirect(auth, provider);
			return;
		}
		throw e;
	}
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
