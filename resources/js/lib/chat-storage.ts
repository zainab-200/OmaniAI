/**
 * Assistant conversations are kept ONLY in this browser (localStorage), never on the server.
 * Each account has its own key, so two people using the same browser don't see each other's chats.
 * Storage can be full, blocked or cleared at any time, so every access is wrapped in try/catch
 * and the page keeps working without it.
 */

export type Task = 'chat' | 'summarize' | 'write';

export type ChatMessage = {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    truncated?: boolean;
};

export type Conversation = {
    id: string;
    title: string;
    task: Task;
    messages: ChatMessage[];
    updatedAt: number;
};

/** Oldest conversations are dropped beyond this, to stay well inside the browser's storage quota. */
export const MAX_CONVERSATIONS = 50;

const TASKS: Task[] = ['chat', 'summarize', 'write'];

function storageKey(userId: number): string {
    return `omaniai.chats.v1.${userId}`;
}

export function newId(): string {
    return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** A short title from the first message: first line, at most 48 characters. */
export function titleFrom(text: string): string {
    const line = text.trim().split('\n')[0].trim();
    return line.length > 48 ? `${line.slice(0, 48).trimEnd()}…` : line;
}

function isMessage(value: unknown): value is ChatMessage {
    const m = value as ChatMessage;
    return !!m && typeof m.id === 'string' && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string';
}

function isConversation(value: unknown): value is Conversation {
    const c = value as Conversation;
    return (
        !!c &&
        typeof c.id === 'string' &&
        typeof c.title === 'string' &&
        TASKS.includes(c.task) &&
        typeof c.updatedAt === 'number' &&
        Array.isArray(c.messages) &&
        c.messages.every(isMessage)
    );
}

/** Newest first. Anything malformed (edited by hand, older format) is ignored. */
export function loadConversations(userId: number): Conversation[] {
    try {
        const raw = window.localStorage.getItem(storageKey(userId));
        const parsed: unknown = raw ? JSON.parse(raw) : [];

        return Array.isArray(parsed) ? parsed.filter(isConversation).sort((a, b) => b.updatedAt - a.updatedAt) : [];
    } catch {
        return [];
    }
}

/** Returns false when the browser refused to store (quota or blocked storage). */
export function saveConversations(userId: number, conversations: Conversation[]): boolean {
    const kept = conversations
        .filter((c) => c.messages.length > 0)
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .slice(0, MAX_CONVERSATIONS);

    try {
        if (kept.length === 0) window.localStorage.removeItem(storageKey(userId));
        else window.localStorage.setItem(storageKey(userId), JSON.stringify(kept));
        return true;
    } catch {
        return false;
    }
}

export function clearConversations(userId: number): void {
    try {
        window.localStorage.removeItem(storageKey(userId));
    } catch {
        // Nothing stored or storage blocked: nothing to clear.
    }
}
