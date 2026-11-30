import { persistentStorage } from '@/lib/persistentStorage';

export interface SukiBotMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  createdAt: string;
}

export interface SukiBotConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: SukiBotMessage[];
}

const STORAGE_KEY = 'suki_bot_conversations_v1';
const MAX_CONVERSATIONS = 15;
const MAX_MESSAGES_PER_CONVERSATION = 40;

export const WELCOME_MESSAGE: SukiBotMessage = {
  id: 'welcome',
  sender: 'bot',
  text: 'Oi! Sou a SukiBot. Posso te ajudar a escolher um doce, consultar cupons ou tirar dúvidas sobre pedidos?',
  createdAt: '',
};

interface SukiBotHistoryState {
  loaded: boolean;
  activeId: string | null;
  conversations: SukiBotConversation[];
}

let state: SukiBotHistoryState = {
  loaded: false,
  activeId: null,
  conversations: [],
};

let loadPromise: Promise<void> | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function persist(conversations: SukiBotConversation[]) {
  const trimmed = conversations
    .slice(0, MAX_CONVERSATIONS)
    .map((conv) => ({
      ...conv,
      messages: conv.messages.slice(-MAX_MESSAGES_PER_CONVERSATION),
    }));
  void persistentStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
}

function buildTitleFromMessage(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return 'Nova conversa';
  return clean.length > 48 ? `${clean.slice(0, 48)}...` : clean;
}

export const sukibotHistoryStore = {
  get: () => state,

  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  async load(): Promise<void> {
    if (state.loaded) return;
    if (loadPromise) return loadPromise;

    loadPromise = (async () => {
      try {
        const raw = await persistentStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        const valid: SukiBotConversation[] = Array.isArray(parsed)
          ? parsed.filter(
              (c): c is SukiBotConversation =>
                !!c &&
                typeof c.id === 'string' &&
                Array.isArray(c.messages) &&
                c.messages.length > 0,
            )
          : [];

        valid.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

        state = {
          loaded: true,
          activeId: valid[0]?.id ?? null,
          conversations: valid,
        };
      } catch {
        state = { loaded: true, activeId: null, conversations: [] };
      } finally {
        loadPromise = null;
        emit();
      }
    })();

    return loadPromise;
  },

  startNewConversation() {
    state = { ...state, activeId: null };
    emit();
  },

  selectConversation(id: string) {
    if (state.conversations.some((c) => c.id === id)) {
      state = { ...state, activeId: id };
      emit();
    }
  },

  appendMessage(msg: SukiBotMessage): string {
    const now = msg.createdAt || new Date().toISOString();
    let activeId = state.activeId;
    let nextConversations: SukiBotConversation[];

    if (!activeId) {
      activeId = `conv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newConv: SukiBotConversation = {
        id: activeId,
        title: msg.sender === 'user' ? buildTitleFromMessage(msg.text) : 'Conversa SukiBot',
        createdAt: now,
        updatedAt: now,
        messages: [msg],
      };
      nextConversations = [newConv, ...state.conversations].slice(0, MAX_CONVERSATIONS);
    } else {
      const existing = state.conversations.find((c) => c.id === activeId);
      if (!existing) {
        const newConv: SukiBotConversation = {
          id: activeId,
          title: msg.sender === 'user' ? buildTitleFromMessage(msg.text) : 'Conversa SukiBot',
          createdAt: now,
          updatedAt: now,
          messages: [msg],
        };
        nextConversations = [newConv, ...state.conversations].slice(0, MAX_CONVERSATIONS);
      } else {
        const updated: SukiBotConversation = {
          ...existing,
          title:
            existing.title === 'Conversa SukiBot' && msg.sender === 'user'
              ? buildTitleFromMessage(msg.text)
              : existing.title,
          updatedAt: now,
          messages: [...existing.messages, msg].slice(-MAX_MESSAGES_PER_CONVERSATION),
        };
        nextConversations = [
          updated,
          ...state.conversations.filter((c) => c.id !== activeId),
        ];
      }
    }

    state = {
      ...state,
      loaded: true,
      activeId,
      conversations: nextConversations,
    };
    emit();
    persist(nextConversations);
    return activeId;
  },

  deleteConversation(id: string) {
    const nextConversations = state.conversations.filter((c) => c.id !== id);
    const nextActiveId =
      state.activeId === id ? (nextConversations[0]?.id ?? null) : state.activeId;

    state = {
      ...state,
      activeId: nextActiveId,
      conversations: nextConversations,
    };
    emit();
    persist(nextConversations);
  },
};
