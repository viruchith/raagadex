import { COL, type LookupCollection } from './collections';

export const LOOKUP_COLLECTIONS: LookupCollection[] = [
	COL.ragams,
	COL.thaalams,
	COL.composers,
	COL.songTypes,
	COL.teachers,
	COL.movies,
	COL.musicDirectors,
	COL.actors,
	COL.moods
];

export const LOOKUP_LABELS: Record<LookupCollection, string> = {
	ragams: 'Ragams',
	thaalams: 'Thaalams',
	composers: 'Composers',
	songTypes: 'Song types',
	teachers: 'Teachers',
	movies: 'Movies',
	musicDirectors: 'Music directors',
	actors: 'Actors',
	moods: 'Moods'
};

export function isLookupCollection(s: string): s is LookupCollection {
	return (LOOKUP_COLLECTIONS as string[]).includes(s);
}
