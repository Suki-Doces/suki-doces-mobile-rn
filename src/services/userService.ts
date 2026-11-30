import { Platform } from 'react-native';
import type { PickedImage } from '@/lib/imagePicker';
import { apiFetch } from './api';
import { sessionStore } from './session';

export interface UserAddress {
  id_endereco?: number;
  cep?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade: string;
  estado: string;
}

export interface UserProfile {
  id_usuario: number;
  nome: string;
  email: string;
  telefone: string | null;
  cpf: string | null;
  enderecos: unknown;
  data_nascimento: string | null;
  foto_perfil: string | null;
  role: string | null;
  data_criacao: string;
  status_id: boolean | null;
  email_verificado: boolean;
}

interface AdminProfile {
  id_admin: number;
  nome: string;
  email: string;
  foto_perfil: string | null;
}

/** Extrai o endereço principal mesmo no formato legado (array de strings ou objeto único). */
export function extractMainAddress(addresses: unknown): UserAddress | null {
  let list: unknown = addresses;
  if (typeof list === 'string') {
    try {
      list = JSON.parse(list);
    } catch {
      return null;
    }
  }
  if (list && typeof list === 'object' && !Array.isArray(list)) {
    list = [list];
  }
  if (!Array.isArray(list) || list.length === 0) return null;

  const first = list[0];
  if (first && typeof first === 'object' && !Array.isArray(first)) {
    const rec = first as Record<string, unknown>;
    const estado = String(rec.estado ?? rec.state ?? '').trim().toUpperCase();
    const cidade = String(rec.cidade ?? rec.city ?? '').trim();
    if (!estado && !cidade) return null;
    return {
      id_endereco: rec.id_endereco ? Number(rec.id_endereco) : undefined,
      cep: rec.cep ? String(rec.cep) : '',
      logradouro: rec.logradouro ? String(rec.logradouro) : String(rec.rua ?? ''),
      numero: rec.numero ? String(rec.numero) : '',
      complemento: rec.complemento ? String(rec.complemento) : '',
      bairro: rec.bairro ? String(rec.bairro) : '',
      cidade,
      estado,
    };
  }

  if (typeof first === 'string') {
    const [cidade = '', estado = ''] = String(list[5] ?? '').split(' - ');
    return {
      cep: String(list[0] ?? ''),
      logradouro: String(list[1] ?? ''),
      numero: String(list[2] ?? ''),
      complemento: String(list[3] ?? ''),
      bairro: String(list[4] ?? ''),
      cidade: cidade.trim(),
      estado: estado.trim().toUpperCase(),
    };
  }

  return null;
}

export interface UpdateProfilePayload {
  nome?: string;
  telefone?: string;
  cpf?: string;
  data_nascimento?: string;
  enderecos?: UserAddress[];
}

let sessionProfileSyncInFlight: Promise<void> | null = null;

export const userService = {
  resetSyncState() {
    sessionProfileSyncInFlight = null;
  },

  async getProfile(): Promise<UserProfile> {
    const data = await apiFetch<{ user: UserProfile }>('/usuario/perfil');
    return data.user;
  },

  async getAdminProfile(): Promise<AdminProfile> {
    return apiFetch<AdminProfile>('/admin/configuracoes');
  },

  /**
   * Atualiza nome e foto_perfil na sessão local tanto para cliente quanto para admin.
   */
  syncSessionProfile(): Promise<void> {
    const current = sessionStore.get();
    if (!current) return Promise.resolve();
    const targetUserId = current.user.id;

    if (!sessionProfileSyncInFlight) {
      sessionProfileSyncInFlight = (async () => {
        try {
          if (current.user.nivel === 'admin') {
            const admin = await userService.getAdminProfile();
            const latest = sessionStore.get();
            if (latest && latest.user.id === targetUserId && admin) {
              const nextPhoto = admin.foto_perfil ?? null;
              const nextName = admin.nome || latest.user.nome;
              if (latest.user.foto_perfil !== nextPhoto || latest.user.nome !== nextName) {
                await sessionStore.save({
                  ...latest,
                  user: { ...latest.user, nome: nextName, foto_perfil: nextPhoto },
                });
              }
            }
          } else {
            const profile = await userService.getProfile();
            const latest = sessionStore.get();
            if (latest && latest.user.id === targetUserId && profile) {
              const nextPhoto = profile.foto_perfil ?? null;
              const nextName = profile.nome || latest.user.nome;
              if (latest.user.foto_perfil !== nextPhoto || latest.user.nome !== nextName) {
                await sessionStore.save({
                  ...latest,
                  user: { ...latest.user, nome: nextName, foto_perfil: nextPhoto },
                });
              }
            }
          }
        } catch {
          // Melhor esforço: não bloqueia o app em caso de rede instável.
        } finally {
          sessionProfileSyncInFlight = null;
        }
      })();
    }

    return sessionProfileSyncInFlight;
  },

  async updateProfile(payload: UpdateProfilePayload): Promise<UserProfile | null> {
    const body: Record<string, unknown> = {};
    if (payload.nome?.trim()) body.nome = payload.nome.trim();
    if (payload.telefone !== undefined) body.telefone = payload.telefone.replace(/\D/g, '');
    if (payload.cpf?.trim()) body.cpf = payload.cpf.replace(/\D/g, '');
    if (payload.data_nascimento?.trim()) body.data_nascimento = payload.data_nascimento.trim();
    if (payload.enderecos) body.enderecos = payload.enderecos;

    const data = await apiFetch<{ user: UserProfile | null }>('/usuario/perfil', {
      method: 'PUT',
      body: JSON.stringify(body),
    });

    if (data.user) {
      const current = sessionStore.get();
      if (current) {
        await sessionStore.save({
          ...current,
          user: {
            ...current.user,
            nome: data.user.nome,
            foto_perfil: data.user.foto_perfil,
          },
        });
      }
    }
    return data.user;
  },

  /**
   * Envia a foto de perfil (campo multipart `foto_perfil`) tanto para cliente
   * (`PUT /usuario/perfil`) quanto para administrador (`PUT /admin/configuracoes`),
   * atualizando imediatamente a sessão local.
   */
  async uploadProfilePhoto(image: PickedImage): Promise<string | null> {
    const current = sessionStore.get();
    if (!current) {
      throw new Error('Entre na sua conta para alterar a foto de perfil.');
    }

    const formData = new FormData();
    if (Platform.OS === 'web') {
      if (image.webFile) {
        formData.append('foto_perfil', image.webFile, image.fileName);
      } else {
        const blob = await fetch(image.uri).then((r) => r.blob());
        formData.append('foto_perfil', blob, image.fileName);
      }
    } else {
      formData.append('foto_perfil', {
        uri: image.uri,
        name: image.fileName || `perfil-${Date.now()}.jpg`,
        type: image.mimeType || 'image/jpeg',
      } as unknown as Blob);
    }

    if (current.user.nivel === 'admin') {
      await apiFetch('/admin/configuracoes', {
        method: 'PUT',
        body: formData,
      });
      sessionProfileSyncInFlight = null;
      await userService.syncSessionProfile();
      return sessionStore.get()?.user.foto_perfil ?? null;
    }

    const data = await apiFetch<{ user: UserProfile | null }>('/usuario/perfil', {
      method: 'PUT',
      body: formData,
    });

    const newPhoto = data.user?.foto_perfil ?? null;
    const latest = sessionStore.get();
    if (latest && data.user) {
      await sessionStore.save({
        ...latest,
        user: {
          ...latest.user,
          nome: data.user.nome || latest.user.nome,
          foto_perfil: newPhoto,
        },
      });
    }
    return newPhoto;
  },

  async changePassword(senhaAtual: string, novaSenha: string): Promise<void> {
    await apiFetch('/usuario/senha', {
      method: 'PUT',
      body: JSON.stringify({ senhaAtual, novaSenha }),
    });
  },

  async verifyEmail(token: string): Promise<void> {
    await apiFetch('/usuario/verificar-email', {
      method: 'GET',
      anonymous: true,
      params: { token: token.trim() },
    });
  },
};
