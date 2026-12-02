import { apiFetch } from './api';
import { cartStore } from './cartStore';
import { sessionStore, type Session, type SessionUser } from './session';
import { userService } from './userService';

export interface AuthResponse {
  message?: string;
  token?: string;
  accessToken?: string;
  refreshToken?: string;
  user: SessionUser & { email_verificado?: boolean };
}

export interface RegisterPayload {
  nome: string;
  telefone: string;
  email: string;
  senha: string;
}

export interface ResetPasswordPayload {
  email: string;
  novaSenha: string;
}

export type RegisterResult =
  | { status: 'logged-in'; session: Session }
  | { status: 'verification-pending' };

async function startSession(response: AuthResponse): Promise<Session> {
  const accessToken = response.accessToken ?? response.token;
  if (!accessToken || !response.refreshToken) {
    throw new Error('Resposta de login inválida.');
  }
  const session: Session = {
    accessToken,
    refreshToken: response.refreshToken,
    user: {
      id: response.user.id,
      nome: response.user.nome,
      email: response.user.email,
      nivel: response.user.nivel,
      foto_perfil: response.user.foto_perfil ?? null,
    },
  };
  await sessionStore.save(session);
  await Promise.all([
    cartStore.syncGuestCart().catch(() => undefined),
    userService.syncSessionProfile().catch(() => undefined),
  ]);
  return sessionStore.get() ?? session;
}

export const authService = {
  async login(email: string, password: string): Promise<Session> {
    const response = await apiFetch<AuthResponse>('/usuario/login', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim(), senha: password }),
    });
    return startSession(response);
  },

  async register(payload: RegisterPayload): Promise<RegisterResult> {
    const response = await apiFetch<AuthResponse>('/usuario/registro', {
      method: 'POST',
      body: JSON.stringify({
        nome: payload.nome.trim(),
        email: payload.email.trim(),
        senha: payload.senha,
        telefone: payload.telefone.replace(/\D/g, ''),
      }),
    });
    if (response.user?.email_verificado === false) {
      return { status: 'verification-pending' };
    }
    return { status: 'logged-in', session: await startSession(response) };
  },

  async resetPassword(payload: ResetPasswordPayload): Promise<void> {
    await apiFetch('/usuario/redefinir-senha', {
      method: 'POST',
      body: JSON.stringify({
        email: payload.email.trim(),
        novaSenha: payload.novaSenha,
      }),
    });
  },

  async logout(): Promise<void> {
    const session = sessionStore.get();
    userService.resetSyncState();
    // Limpa o carrinho local e de visitante imediatamente antes de encerrar a sessão,
    // evitando que produtos da conta atual sincronizem em outra conta.
    await cartStore.clearOnLogout();

    if (session) {
      await apiFetch('/usuario/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken: session.refreshToken }),
      }).catch(() => undefined);
    }

    await sessionStore.clear();
    await cartStore.clearOnLogout();
  },
};
