export const FILM_DECADES = ['Vintage', 'Retro', 'Latest'] as const;
export type FilmDecade = (typeof FILM_DECADES)[number];
