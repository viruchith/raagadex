import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import { getFirebasePublicConfig } from './env';

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let storage: FirebaseStorage | null = null;

export function getFirebaseApp(): FirebaseApp {
	const cfg = getFirebasePublicConfig();
	if (!cfg.isConfigured) {
		throw new Error(
			`Firebase is not configured. Set: ${cfg.missingKeys.join(', ')}`
		);
	}
	if (!app) {
		app = initializeApp({
			apiKey: cfg.apiKey,
			authDomain: cfg.authDomain,
			projectId: cfg.projectId,
			storageBucket: cfg.storageBucket,
			appId: cfg.appId
		});
	}
	return app;
}

export function getFirebaseAuth(): Auth {
	if (!auth) auth = getAuth(getFirebaseApp());
	return auth;
}

export function getFirebaseDb(): Firestore {
	if (!db) db = getFirestore(getFirebaseApp());
	return db;
}

export function getFirebaseStorage(): FirebaseStorage {
	if (!storage) storage = getStorage(getFirebaseApp());
	return storage;
}
