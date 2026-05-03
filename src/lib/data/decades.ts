/** Common film decades for searchable dropdown; custom values allowed. */
export const FILM_DECADES: string[] = [];
for (let d = 1930; d <= 2030; d += 10) {
	FILM_DECADES.push(`${d}s`);
}
