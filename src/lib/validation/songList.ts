import type { ListVisibility, SongList, SongListItem, SongListItemKind } from '$lib/models/schema';

const MAX = { title: 300, description: 5000, notes: 8000 };

function trim(s: unknown): string {
	return typeof s === 'string' ? s.trim() : '';
}

export function assertVisibility(v: unknown): ListVisibility {
	if (v === 'private' || v === 'shared' || v === 'public') return v;
	throw new Error('Invalid list visibility');
}

export function assertSongKind(v: unknown): SongListItemKind {
	if (v === 'carnatic' || v === 'film') return v;
	throw new Error('Invalid song kind');
}

export type SongListInput = {
	title: string;
	description?: string;
	pinned?: boolean;
	visibility: ListVisibility;
	sharedWith?: Record<string, boolean>;
	items?: Record<string, SongListItem>;
};

export function validateSongListInput(input: SongListInput, opts?: { partial?: boolean }) {
	const partial = opts?.partial ?? false;
	const title = trim(input.title);
	if (!partial && !title) throw new Error('List title is required');
	if (title.length > MAX.title) throw new Error('Title too long');
	const description = trim(input.description);
	if (description.length > MAX.description) throw new Error('Description too long');
	const visibility = assertVisibility(input.visibility);
	if (visibility === 'shared' && input.sharedWith) {
		for (const uid of Object.keys(input.sharedWith)) {
			if (!/^[a-zA-Z0-9_-]+$/.test(uid) || uid.length < 10 || uid.length > 128) {
				throw new Error('Invalid student UID');
			}
		}
	}
	const pinned = input.pinned === true;
	return {
		title,
		description,
		pinned,
		visibility,
		sharedWith: visibility === 'shared' ? (input.sharedWith ?? {}) : {},
		items: input.items
	};
}

export function normalizeListItems(items: Record<string, SongListItem>): Record<string, SongListItem> {
	const out: Record<string, SongListItem> = {};
	for (const [id, it] of Object.entries(items)) {
		if (!it?.songId || !it?.songKind) continue;
		const songKind = assertSongKind(it.songKind);
		const notes = trim(it.notes);
		if (notes.length > MAX.notes) throw new Error('Item notes too long');
		out[id] = {
			songKind,
			songId: it.songId,
			order: Number(it.order) || 0,
			...(notes ? { notes } : {})
		};
	}
	return out;
}

export function buildSongListRecord(
	ownerId: string,
	v: ReturnType<typeof validateSongListInput>,
	existing?: SongList
): SongList {
	const now = Date.now();
	const items = v.items ? normalizeListItems(v.items) : (existing?.items ?? {});
	return {
		ownerId,
		title: v.title || existing?.title || 'Untitled',
		description: v.description ?? existing?.description ?? '',
		pinned: v.pinned,
		visibility: v.visibility,
		sharedWith: v.visibility === 'shared' ? v.sharedWith : {},
		createdAt: existing?.createdAt ?? now,
		updatedAt: now,
		items
	};
}
