import type { CarnaticSong, FilmSong } from '$lib/models/schema';

export function emptyCarnaticSong(ownerId: string, songName: string): CarnaticSong {
	const now = Date.now();
	return {
		ownerId,
		songName,
		ragamRef: null,
		thaalamRef: null,
		composerRef: null,
		songTypeRef: null,
		teacherRef: null,
		uniqueness: '',
		notes: '',
		mp3Files: [],
		attachments: [],
		moodRef: null,
		tags: [],
		createdAt: now,
		updatedAt: now
	};
}

export function emptyFilmSong(ownerId: string, songName: string, decade: string): FilmSong {
	const now = Date.now();
	return {
		ownerId,
		songName,
		movieRef: null,
		decade,
		ragamRef: null,
		thaalamRef: null,
		musicDirectorRef: null,
		uniqueness: '',
		notes: '',
		refLinks: [],
		mp3Files: [],
		attachments: [],
		accompaniments: [],
		tags: [],
		createdAt: now,
		updatedAt: now
	};
}
