/**
 * RaagaDex Firestore models — CarnaticSongs / FilmSongs + lookup collections.
 * Associative fields use DocumentReference in Firestore.
 */

import type { DocumentReference } from 'firebase/firestore';

export type ListVisibility = 'private' | 'shared' | 'public';

export type SongListItemKind = 'carnatic' | 'film';

export interface SongListItem {
	songKind: SongListItemKind;
	songId: string;
	order: number;
	notes?: string;
}

export interface SongList {
	ownerId: string;
	title: string;
	description?: string;
	/** When true, list is highlighted on the dashboard with song previews. */
	pinned?: boolean;
	visibility: ListVisibility;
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

/** Lookup: Ragams */
export interface Ragam {
	ownerId: string;
	name: string;
	details?: string;
	createdAt: number;
	updatedAt: number;
}

/** Lookup: Thaalams */
export interface Thaalam {
	ownerId: string;
	name: string;
	beats?: string;
	createdAt: number;
	updatedAt: number;
}

/** Lookup: Composers */
export interface Composer {
	ownerId: string;
	name: string;
	bio?: string;
	createdAt: number;
	updatedAt: number;
}

/** Lookup: Song types */
export interface SongType {
	ownerId: string;
	categoryName: string;
	createdAt: number;
	updatedAt: number;
}

/** Lookup: Teachers — `teacherId` is the secondary identifier from the spec */
export interface Teacher {
	ownerId: string;
	name: string;
	teacherId: string;
	createdAt: number;
	updatedAt: number;
}

/** Lookup: Music directors */
export interface MusicDirector {
	ownerId: string;
	name: string;
	createdAt: number;
	updatedAt: number;
}

/** Lookup: Actors */
export interface Actor {
	ownerId: string;
	name: string;
	createdAt: number;
	updatedAt: number;
}

/** Lookup: Movies */
export interface Movie {
	ownerId: string;
	title: string;
	musicDirectorRef: DocumentReference;
	actorRefs: DocumentReference[];
	createdAt: number;
	updatedAt: number;
}

/** Lookup: Moods */
export interface Mood {
	ownerId: string;
	moodName: string;
	createdAt: number;
	updatedAt: number;
}

export interface CarnaticMp3File {
	url: string;
	name: string;
}

export interface CarnaticAttachment {
	url: string;
	fileType: string;
}

/** Carnatic song document */
export interface CarnaticSong {
	ownerId: string;
	songName: string;
	ragamRef: DocumentReference | null;
	thaalamRef: DocumentReference | null;
	composerRef: DocumentReference | null;
	songTypeRef: DocumentReference | null;
	teacherRef: DocumentReference | null;
	uniqueness?: string;
	notes?: string;
	mp3Files: CarnaticMp3File[];
	attachments: CarnaticAttachment[];
	moodRef: DocumentReference | null;
	tags: string[];
	createdAt: number;
	updatedAt: number;
}

export interface FilmMp3File {
	url: string;
	title: string;
	desc?: string;
}

export interface FilmAttachment {
	url: string;
	type: string;
}

export interface FilmAccompaniment {
	instrument: string;
	notesFileUrl: string;
}

/** Film song document */
export interface FilmSong {
	ownerId: string;
	songName: string;
	movieRef: DocumentReference | null;
	decade: string;
	ragamRef: DocumentReference | null;
	thaalamRef: DocumentReference | null;
	musicDirectorRef: DocumentReference | null;
	uniqueness?: string;
	notes?: string;
	refLinks: string[];
	mp3Files: FilmMp3File[];
	attachments: FilmAttachment[];
	accompaniments: FilmAccompaniment[];
	tags: string[];
	createdAt: number;
	updatedAt: number;
}
