import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';
import { isLookupCollection } from '$lib/firestore/lookupKinds';

export const load: PageLoad = ({ params }) => {
	if (!isLookupCollection(params.kind)) throw error(404, 'Unknown lookup');
	if (!params.id) throw error(404, 'Missing id');
	return { kind: params.kind, id: params.id };
};
