import {
	PUBLIC_FIREBASE_API_KEY,
	PUBLIC_FIREBASE_APP_ID,
	PUBLIC_FIREBASE_AUTH_DOMAIN,
	PUBLIC_FIREBASE_PROJECT_ID,
	PUBLIC_FIREBASE_STORAGE_BUCKET
} from '$env/static/public';

export function getFirebasePublicConfig() {
	const apiKey = PUBLIC_FIREBASE_API_KEY ?? '';
	const authDomain = PUBLIC_FIREBASE_AUTH_DOMAIN ?? '';
	const projectId = PUBLIC_FIREBASE_PROJECT_ID ?? '';
	const storageBucket = PUBLIC_FIREBASE_STORAGE_BUCKET ?? '';
	const appId = PUBLIC_FIREBASE_APP_ID ?? '';
	const missing = [
		!apiKey && 'PUBLIC_FIREBASE_API_KEY',
		!authDomain && 'PUBLIC_FIREBASE_AUTH_DOMAIN',
		!projectId && 'PUBLIC_FIREBASE_PROJECT_ID',
		!storageBucket && 'PUBLIC_FIREBASE_STORAGE_BUCKET',
		!appId && 'PUBLIC_FIREBASE_APP_ID'
	].filter(Boolean);
	return {
		apiKey,
		authDomain,
		projectId,
		storageBucket,
		appId,
		isConfigured: missing.length === 0,
		missingKeys: missing as string[]
	};
}
