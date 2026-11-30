import { useEffect, useSyncExternalStore } from 'react';
import { sessionStore } from '@/services/session';
import { userService } from '@/services/userService';

let syncedUserId: number | null = null;

/** Sessão atual (null = visitante). Restaura a sessão salva e sincroniza foto de perfil (cliente/admin). */
export function useSession() {
  const session = useSyncExternalStore(sessionStore.subscribe, sessionStore.get, sessionStore.get);
  const restored = useSyncExternalStore(
    sessionStore.subscribe,
    sessionStore.isRestored,
    sessionStore.isRestored,
  );

  useEffect(() => {
    if (!sessionStore.isRestored()) {
      void sessionStore.restore().then((restoredSession) => {
        if (restoredSession && syncedUserId !== restoredSession.user.id) {
          syncedUserId = restoredSession.user.id;
          void userService.syncSessionProfile();
        }
      });
    } else if (session && syncedUserId !== session.user.id) {
      syncedUserId = session.user.id;
      void userService.syncSessionProfile();
    } else if (!session) {
      syncedUserId = null;
    }
  }, [session]);

  return { session, user: session?.user ?? null, isLoggedIn: !!session, restored };
}
