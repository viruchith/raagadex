import {
	doc,
	getDoc,
	onSnapshot,
	setDoc,
	type Firestore,
	type Unsubscribe
} from 'firebase/firestore';
import type { TodoItem, UserProfile } from '$lib/models/schema';
import { COL } from '$lib/firestore/collections';

export function subscribeMyTodos(
	db: Firestore,
	uid: string,
	cb: (items: Array<{ id: string; item: TodoItem }>) => void
): Unsubscribe {
	return onSnapshot(
		doc(db, COL.users, uid),
		(snap) => {
			if (!snap.exists()) {
				cb([]);
				return;
			}
			const data = snap.data() as UserProfile;
			const raw = data.todoItems ?? {};
			const rows = Object.entries(raw)
				.map(([id, item]) => ({ id, item }))
				.filter((row) => typeof row.item?.text === 'string')
				.sort((a, b) => (b.item.createdAt ?? 0) - (a.item.createdAt ?? 0));
			cb(rows);
		},
		() => cb([])
	);
}

export async function addTodoItem(db: Firestore, uid: string, text: string): Promise<void> {
	const clean = text.trim();
	if (!clean) throw new Error('Todo text is required');
	const userRef = doc(db, COL.users, uid);
	const snap = await getDoc(userRef);
	if (!snap.exists()) throw new Error('User profile not found');
	const data = snap.data() as UserProfile;
	const current = data.todoItems ?? {};
	const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
	await setDoc(
		userRef,
		{
			todoItems: {
				...current,
				[id]: { text: clean, createdAt: Date.now() }
			},
			updatedAt: Date.now()
		},
		{ merge: true }
	);
}
