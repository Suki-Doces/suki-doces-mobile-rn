import { useEffect, useSyncExternalStore } from 'react';
import { cartStore } from '@/services/cartStore';
import { sessionStore } from '@/services/session';

export function useCart() {
  const cart = useSyncExternalStore(cartStore.subscribe, cartStore.get, cartStore.get);

  useEffect(() => {
    if (!sessionStore.isRestored()) {
      void sessionStore.restore();
    }
  }, []);

  return cart;
}
