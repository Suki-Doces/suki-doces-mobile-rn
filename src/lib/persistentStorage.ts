import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const CHUNK_SIZE = 1800;

/**
 * Armazenamento persistente cross-platform sem depender de pacotes extras:
 * - Web: localStorage
 * - iOS/Android: SecureStore com particionamento automático em blocos de 1800 chars
 *   (evita o limite de 2048 bytes por chave do SecureStore).
 */
export const persistentStorage = {
  async getItem(key: string): Promise<string | null> {
    try {
      if (Platform.OS === 'web') {
        return globalThis.localStorage?.getItem(key) ?? null;
      }

      const metaRaw = await SecureStore.getItemAsync(`${key}_meta`);
      if (!metaRaw) {
        return SecureStore.getItemAsync(key);
      }

      const meta = JSON.parse(metaRaw) as { count?: number };
      const count = typeof meta.count === 'number' ? meta.count : 0;
      if (count <= 0) return null;

      const chunks: string[] = [];
      for (let i = 0; i < count; i++) {
        const part = await SecureStore.getItemAsync(`${key}_c${i}`);
        if (part === null) return null;
        chunks.push(part);
      }
      return chunks.join('');
    } catch {
      return null;
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        globalThis.localStorage?.setItem(key, value);
        return;
      }

      const prevMetaRaw = await SecureStore.getItemAsync(`${key}_meta`);
      let prevCount = 0;
      if (prevMetaRaw) {
        try {
          const parsed = JSON.parse(prevMetaRaw) as { count?: number };
          prevCount = typeof parsed.count === 'number' ? parsed.count : 0;
        } catch {
          prevCount = 0;
        }
      }

      const chunks: string[] = [];
      for (let i = 0; i < value.length; i += CHUNK_SIZE) {
        chunks.push(value.slice(i, i + CHUNK_SIZE));
      }

      for (let i = 0; i < chunks.length; i++) {
        await SecureStore.setItemAsync(`${key}_c${i}`, chunks[i]);
      }

      await SecureStore.setItemAsync(`${key}_meta`, JSON.stringify({ count: chunks.length }));

      for (let i = chunks.length; i < prevCount; i++) {
        await SecureStore.deleteItemAsync(`${key}_c${i}`).catch(() => undefined);
      }
    } catch {
      // Melhor esforço: mantém estado em memória se o storage falhar.
    }
  },

  async removeItem(key: string): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        globalThis.localStorage?.removeItem(key);
        return;
      }

      const metaRaw = await SecureStore.getItemAsync(`${key}_meta`);
      if (metaRaw) {
        try {
          const parsed = JSON.parse(metaRaw) as { count?: number };
          const count = typeof parsed.count === 'number' ? parsed.count : 0;
          for (let i = 0; i < count; i++) {
            await SecureStore.deleteItemAsync(`${key}_c${i}`).catch(() => undefined);
          }
        } catch {
          // Ignore
        }
        await SecureStore.deleteItemAsync(`${key}_meta`).catch(() => undefined);
      }
      await SecureStore.deleteItemAsync(key).catch(() => undefined);
    } catch {
      // Ignore
    }
  },
};
