import { type Conversation, clearConversations, loadConversations, saveConversations } from '@/lib/chat-storage';
import { useSyncExternalStore } from 'react';

/**
 * One shared copy of the assistant chats for this browser tab, so the side menu
 * (chat list under "Text assistant") and the assistant page always agree.
 * It lives in memory across Inertia page visits and is saved with chat-storage
 * (this browser only, never the server).
 */

type State = {
    userId: number | null;
    conversations: Conversation[];
    /** null = a new, empty chat. */
    activeId: string | null;
    /** True while a reply is on its way; switching chats waits until it arrives. */
    busy: boolean;
    storageFailed: boolean;
};

let state: State = { userId: null, conversations: [], activeId: null, busy: false, storageFailed: false };
const listeners = new Set<() => void>();

function set(next: Partial<State>) {
    state = { ...state, ...next };
    listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

/** Loads the account's chats the first time they are needed (or after switching accounts). */
function ensureUser(userId: number) {
    if (state.userId !== userId) {
        state = { userId, conversations: loadConversations(userId), activeId: null, busy: false, storageFailed: false };
    }
}

export function useChats(userId: number): State {
    ensureUser(userId);
    return useSyncExternalStore(
        subscribe,
        () => state,
        () => state,
    );
}

export function updateConversations(change: (conversations: Conversation[]) => Conversation[]) {
    const conversations = change(state.conversations);
    const saved = state.userId === null || saveConversations(state.userId, conversations);
    set({ conversations, storageFailed: !saved });
}

export function activeChatId(): string | null {
    return state.activeId;
}

export function setActiveChat(id: string | null) {
    set({ activeId: id });
}

export function setBusy(busy: boolean) {
    set({ busy });
}

export function renameChat(id: string, title: string) {
    const clean = title.trim().slice(0, 80);
    if (clean) updateConversations((list) => list.map((c) => (c.id === id ? { ...c, title: clean } : c)));
}

export function deleteChat(id: string) {
    if (state.busy && id === state.activeId) return;
    updateConversations((list) => list.filter((c) => c.id !== id));
    if (id === state.activeId) set({ activeId: null });
}

export function deleteAllChats() {
    if (state.userId !== null) clearConversations(state.userId);
    set({ conversations: [], activeId: null });
}
