import { apiFetch } from './api';

export interface GeminiHistoryEntry {
  role: 'user' | 'model';
  parts: { text: string }[];
}

export const chatService = {
  async sendMessage(message: string, history: GeminiHistoryEntry[] = []): Promise<string> {
    const data = await apiFetch<{ response: string }>('/chat', {
      method: 'POST',
      anonymous: true,
      body: JSON.stringify({ message, history }),
    });
    return data.response;
  },
};
