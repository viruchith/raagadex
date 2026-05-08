import {
	ref,
	uploadBytesResumable,
	getDownloadURL,
	deleteObject,
	type FirebaseStorage,
	type UploadTaskSnapshot
} from 'firebase/storage';
import type { SongCollection } from '$lib/firestore/collections';

const MAX_AUDIO = 52 * 1024 * 1024;
const MAX_ATTACHMENT = 26 * 1024 * 1024;
const MAX_FILM_ATTACHMENT = 45 * 1024 * 1024;

const audioTypes = new Set(['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/flac', 'audio/x-wav']);
const attachmentTypes = new Set([
	'application/pdf',
	'application/msword',
	'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
	'image/png',
	'image/jpeg',
	'image/webp',
	'image/gif',
	'text/plain'
]);

function assertAudio(file: File) {
	if (file.size <= 0 || file.size > MAX_AUDIO) throw new Error('Invalid audio file size');
	if (!audioTypes.has(file.type)) throw new Error('Unsupported audio type');
}

function assertAttachment(file: File) {
	if (file.size <= 0 || file.size > MAX_ATTACHMENT) throw new Error('Invalid attachment size');
	if (!attachmentTypes.has(file.type)) throw new Error('Unsupported attachment type');
}

function assertFilmAttachmentLoose(file: File) {
	if (file.size <= 0 || file.size > MAX_FILM_ATTACHMENT) throw new Error('Invalid attachment size');
}

function safeName(fileName: string) {
	return fileName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 180);
}

export function buildSongStoragePath(
	ownerId: string,
	songCollection: SongCollection,
	songId: string,
	folder: 'audio' | 'attachments' | 'accompaniment',
	fileName: string
): string {
	const stamp = Date.now();
	return `users/${ownerId}/${songCollection}/${songId}/${folder}/${stamp}_${safeName(fileName)}`;
}

export async function uploadBytesWithProgress(
	storage: FirebaseStorage,
	storagePath: string,
	file: File,
	onProgress?: (percent: number, snapshot: UploadTaskSnapshot) => void
): Promise<string> {
	const r = ref(storage, storagePath);
	const task = uploadBytesResumable(r, file, { contentType: file.type || 'application/octet-stream' });
	return new Promise((resolve, reject) => {
		task.on(
			'state_changed',
			(snap) => {
				if (snap.totalBytes > 0 && onProgress) {
					onProgress(Math.round((100 * snap.bytesTransferred) / snap.totalBytes), snap);
				}
			},
			reject,
			async () => {
				resolve(await getDownloadURL(task.snapshot.ref));
			}
		);
	});
}

export async function uploadCarnaticAudio(
	storage: FirebaseStorage,
	ownerId: string,
	songId: string,
	file: File,
	onProgress?: (pct: number) => void
): Promise<{ url: string; name: string }> {
	assertAudio(file);
	const path = buildSongStoragePath(ownerId, 'carnaticSongs', songId, 'audio', file.name);
	const url = await uploadBytesWithProgress(storage, path, file, (p) => onProgress?.(p));
	return { url, name: file.name };
}

export async function uploadCarnaticAttachment(
	storage: FirebaseStorage,
	ownerId: string,
	songId: string,
	file: File,
	onProgress?: (pct: number) => void
): Promise<{ url: string; fileType: string }> {
	assertAttachment(file);
	const path = buildSongStoragePath(ownerId, 'carnaticSongs', songId, 'attachments', file.name);
	const url = await uploadBytesWithProgress(storage, path, file, (p) => onProgress?.(p));
	return { url, fileType: file.type };
}

export async function uploadFilmAudio(
	storage: FirebaseStorage,
	ownerId: string,
	songId: string,
	file: File,
	onProgress?: (pct: number) => void
): Promise<{ url: string; title: string }> {
	assertAudio(file);
	const path = buildSongStoragePath(ownerId, 'filmSongs', songId, 'audio', file.name);
	const url = await uploadBytesWithProgress(storage, path, file, (p) => onProgress?.(p));
	return { url, title: file.name };
}

export async function uploadFilmAttachment(
	storage: FirebaseStorage,
	ownerId: string,
	songId: string,
	file: File,
	onProgress?: (pct: number) => void
): Promise<{ url: string; type: string }> {
	assertFilmAttachmentLoose(file);
	const path = buildSongStoragePath(ownerId, 'filmSongs', songId, 'attachments', file.name);
	const url = await uploadBytesWithProgress(storage, path, file, (p) => onProgress?.(p));
	return { url, type: file.type || 'application/octet-stream' };
}

export async function uploadFilmAccompanimentNotes(
	storage: FirebaseStorage,
	ownerId: string,
	songId: string,
	file: File,
	onProgress?: (pct: number) => void
): Promise<string> {
	assertFilmAttachmentLoose(file);
	const path = buildSongStoragePath(ownerId, 'filmSongs', songId, 'accompaniment', file.name);
	return uploadBytesWithProgress(storage, path, file, (p) => onProgress?.(p));
}

/** Delete object when you still have the Storage path (gs path not URL). */
export async function deleteStorageObject(storage: FirebaseStorage, storagePath: string) {
	await deleteObject(ref(storage, storagePath));
}
