/**
 * RaagaDex canonical data model (Cloud Firestore).
 * Unified Carnatic + Film song, media maps on the song document, accompaniment, songLists.
 */

export type SongGenre = 'carnatic' | 'film';

export type ListVisibility = 'private' | 'shared' | 'public';

export type ReferenceSourceType = 'youtube' | 'web' | 'other';

/** Stored on the song document at media.audio.{mediaId} */
export interface MediaAudio {
	storagePath: string;
	fileName: string;
	mimeType: string;
	byteSize?: number;
	uploadedAt: number;
}

/** Stored on the song document at media.notation.{mediaId} — PDF or image */
export interface MediaNotation {
	storagePath: string;
	fileName: string;
	mimeType: string;
	byteSize?: number;
	uploadedAt: number;
}

/** Plaintext / lightweight notation on the song document */
export interface MediaTextNotation {
	title?: string;
	content: string;
	updatedAt: number;
}

export interface MediaReference {
	url: string;
	title?: string;
	sourceType?: ReferenceSourceType;
	createdAt: number;
}

export interface SongMedia {
	audio: Record<string, MediaAudio>;
	notation: Record<string, MediaNotation>;
	textNotation: Record<string, MediaTextNotation>;
	references: Record<string, MediaReference>;
}

export interface AccompanimentEntry {
	role: string;
	artistName: string;
}

export interface Song {
	ownerId: string;
	genre: SongGenre;
	title: string;
	ragam?: string;
	thaalam?: string;
	composer?: string;
	musicDirector?: string;
	movie?: string;
	decade?: string;
	uniqueness?: string;
	notes?: string;
	createdAt: number;
	updatedAt: number;
	media: SongMedia;
	accompaniment: Record<string, AccompanimentEntry>;
}

export interface SongListItem {
	songId: string;
	order: number;
	notes?: string;
}

export interface SongList {
	ownerId: string;
	title: string;
	description?: string;
	visibility: ListVisibility;
	/** UIDs granted read access when visibility is shared */
	sharedWith: Record<string, boolean>;
	createdAt: number;
	updatedAt: number;
	items: Record<string, SongListItem>;
}

export interface UserProfile {
	displayName: string;
	email?: string;
	photoURL?: string;
	role: 'musician' | 'student';
	updatedAt: number;
}
