import { ref, uploadBytes, getDownloadURL, deleteObject, type FirebaseStorage } from 'firebase/storage';

const MAX_AUDIO = 52 * 1024 * 1024;
const MAX_NOTATION = 26 * 1024 * 1024;

const audioTypes = new Set(['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/flac', 'audio/x-wav']);
const notationTypes = new Set([
	'application/pdf',
	'image/png',
	'image/jpeg',
	'image/webp',
	'image/gif'
]);

function assertFile(file: File, maxBytes: number, allowed: Set<string>) {
	if (file.size <= 0 || file.size > maxBytes) throw new Error('Invalid file size');
	if (!allowed.has(file.type)) throw new Error('Unsupported file type');
}

export function buildMediaStoragePath(
	ownerId: string,
	songId: string,
	kind: 'audio' | 'notation',
	fileName: string
): string {
	const safe = fileName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 180);
	const stamp = Date.now();
	return `users/${ownerId}/songs/${songId}/${kind}/${stamp}_${safe}`;
}

export async function uploadSongAudio(
	storage: FirebaseStorage,
	ownerId: string,
	songId: string,
	file: File
): Promise<{ storagePath: string; fileName: string; mimeType: string; byteSize: number }> {
	assertFile(file, MAX_AUDIO, audioTypes);
	const storagePath = buildMediaStoragePath(ownerId, songId, 'audio', file.name);
	const r = ref(storage, storagePath);
	await uploadBytes(r, file, { contentType: file.type });
	await getDownloadURL(r);
	return {
		storagePath,
		fileName: file.name,
		mimeType: file.type,
		byteSize: file.size
	};
}

export async function uploadSongNotation(
	storage: FirebaseStorage,
	ownerId: string,
	songId: string,
	file: File
): Promise<{ storagePath: string; fileName: string; mimeType: string; byteSize: number }> {
	assertFile(file, MAX_NOTATION, notationTypes);
	const storagePath = buildMediaStoragePath(ownerId, songId, 'notation', file.name);
	const r = ref(storage, storagePath);
	await uploadBytes(r, file, { contentType: file.type });
	return {
		storagePath,
		fileName: file.name,
		mimeType: file.type,
		byteSize: file.size
	};
}

export async function deleteStorageObject(storage: FirebaseStorage, storagePath: string) {
	await deleteObject(ref(storage, storagePath));
}
