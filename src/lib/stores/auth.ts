import { writable, derived, get } from 'svelte/store';
import type { User } from 'firebase/auth';
import type { UserProfile } from '$lib/models/schema';

export const firebaseUser = writable<User | null>(null);
export const userProfile = writable<UserProfile | null>(null);
export const authReady = writable(false);

export const isSignedIn = derived(firebaseUser, ($u) => $u !== null);

export function getUid(): string | undefined {
	return get(firebaseUser)?.uid;
}
