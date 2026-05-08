/** Firestore collection ids */
export const COL = {
	carnaticSongs: 'carnaticSongs',
	filmSongs: 'filmSongs',
	ragams: 'ragams',
	thaalams: 'thaalams',
	composers: 'composers',
	songTypes: 'songTypes',
	teachers: 'teachers',
	movies: 'movies',
	musicDirectors: 'musicDirectors',
	actors: 'actors',
	moods: 'moods',
	songLists: 'songLists',
	users: 'users'
} as const;

export type LookupCollection =
	| typeof COL.ragams
	| typeof COL.thaalams
	| typeof COL.composers
	| typeof COL.songTypes
	| typeof COL.teachers
	| typeof COL.movies
	| typeof COL.musicDirectors
	| typeof COL.actors
	| typeof COL.moods;

export type SongCollection = typeof COL.carnaticSongs | typeof COL.filmSongs;
