import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';
import { isLookupCollection } from '$lib/firestore/lookupKinds';

export const load: PageLoad = ({ params }) => {
	if (!isLookupCollection(params.kind)) throw error(404, 'Unknown lookup');
	return { kind: params.kind };
};
