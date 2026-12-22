import type { Chat, Message } from '../types/rag';

const CHATS_STORAGE_KEY = 'wikirag_chats_v1';
const ACTIVE_CHAT_ID_KEY = 'wikirag_active_chat_id_v1';

export const DEFAULT_CHAT_TITLE = 'New Chat';

export function generateChatId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `chat-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

export function createNewChat(): Chat {
  const now = Date.now();
  return {
    id: generateChatId(),
    title: DEFAULT_CHAT_TITLE,
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function deriveChatTitle(message: string): string {
  const normalized = message.replace(/\s+/g, ' ').trim();
  if (!normalized) return DEFAULT_CHAT_TITLE;

  const maxChars = 36;
  if (normalized.length <= maxChars) {
    return normalized;
  }

  const sliced = normalized.slice(0, maxChars);
  const lastSpace = sliced.lastIndexOf(' ');
  const prefix = lastSpace > 14 ? sliced.slice(0, lastSpace) : sliced;
  return `${prefix.trimEnd()}…`;
}

function isValidMessage(value: unknown): value is Message {
  if (!value || typeof value !== 'object') return false;
  const msg = value as Partial<Message>;
  return (
    typeof msg.id === 'string' &&
    (msg.role === 'user' || msg.role === 'assistant') &&
    typeof msg.content === 'string' &&
    typeof msg.createdAt === 'number'
  );
}

function isValidChat(value: unknown): value is Chat {
  if (!value || typeof value !== 'object') return false;
  const chat = value as Partial<Chat>;
  return (
    typeof chat.id === 'string' &&
    chat.id.trim().length > 0 &&
    typeof chat.title === 'string' &&
    Array.isArray(chat.messages) &&
    chat.messages.every(isValidMessage) &&
    typeof chat.createdAt === 'number' &&
    typeof chat.updatedAt === 'number'
  );
}

export function loadChatsFromStorage(): Chat[] {
  try {
    const raw = window.localStorage.getItem(CHATS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidChat).map((chat) => ({
      ...chat,
      messages: chat.messages.map((msg) =>
        msg.role === 'assistant' ? { ...msg, showContext: false } : msg
      ),
    }));
  } catch {
    return [];
  }
}

export function saveChatsToStorage(chats: Chat[]): void {
  try {
    window.localStorage.setItem(CHATS_STORAGE_KEY, JSON.stringify(chats));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export function loadActiveChatIdFromStorage(): string | null {
  try {
    const raw = window.localStorage.getItem(ACTIVE_CHAT_ID_KEY);
    return raw && raw.trim().length > 0 ? raw : null;
  } catch {
    return null;
  }
}

export function saveActiveChatIdToStorage(chatId: string): void {
  try {
    window.localStorage.setItem(ACTIVE_CHAT_ID_KEY, chatId);
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}
