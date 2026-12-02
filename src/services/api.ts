import { Platform } from 'react-native';
import { sessionStore } from './session';

const getBaseUrl = () => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/+$/, '');
  }
  // Emulador Android enxerga o localhost do computador em 10.0.2.2.
  return Platform.OS === 'android'
    ? 'http://10.0.2.2:3000/suki-doces'
    : 'http://localhost:3000/suki-doces';
};

export const API_URL = getBaseUrl();

/** Identifica o app como canal de venda: o painel do site mostra "App" nos pedidos feitos aqui. */
const CLIENT_PLATFORM = 'mobile';

/** Rotas de autenticação nunca tentam renovar o token (evita loop). */
const AUTH_ROUTES = [
  '/usuario/login',
  '/usuario/registro',
  '/usuario/refresh',
  '/usuario/verificar-email',
  '/usuario/redefinir-senha',
  '/admin/login',
];

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly body: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | undefined | null>;
  /** Não envia o token mesmo se houver sessão. */
  anonymous?: boolean;
}

/** Token atual (a sessão fica em sessionStore). */
export function getAuthToken() {
  return sessionStore.get()?.accessToken ?? null;
}

/**
 * O NestJS responde a maioria das rotas como { success, message, data }.
 * Removemos o envelope e devolvemos só o `data` (rotas sem envelope voltam como vieram).
 */
export function unwrapEnvelope<T>(body: unknown): T {
  if (
    body !== null &&
    typeof body === 'object' &&
    !Array.isArray(body) &&
    (body as { success?: unknown }).success === true &&
    'data' in body
  ) {
    return (body as { data: T }).data;
  }
  return body as T;
}

export function errorMessage(body: unknown, status: number): string {
  const payload = body as { message?: unknown; mensagem?: unknown } | null;
  const raw = payload?.message ?? payload?.mensagem;
  if (Array.isArray(raw)) return raw.join(' ');
  if (typeof raw === 'string' && raw) return raw;
  if (status === 0) return 'Sem conexão com o servidor.';
  return `Erro na comunicação com o servidor (${status}).`;
}

function buildUrl(endpoint: string, params?: RequestOptions['params']) {
  let url = `${API_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim() !== '') {
        searchParams.append(key, String(value));
      }
    });
    const query = searchParams.toString();
    if (query) url += `?${query}`;
  }
  return url;
}

let refreshInFlight: Promise<string | null> | null = null;

/** Troca o refresh token (uso único no NestJS) por um novo par. Uma renovação por vez. */
export function refreshAccessToken(): Promise<string | null> {
  const session = sessionStore.get();
  if (!session?.refreshToken) return Promise.resolve(null);

  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const response = await fetch(buildUrl('/usuario/refresh'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'X-Client-Platform': CLIENT_PLATFORM,
          },
          body: JSON.stringify({ refreshToken: session.refreshToken }),
        });
        if (!response.ok) {
          await sessionStore.clear();
          return null;
        }
        const pair = unwrapEnvelope<{ accessToken: string; refreshToken: string }>(
          await response.json(),
        );
        await sessionStore.updateTokens(pair.accessToken, pair.refreshToken);
        return pair.accessToken;
      } catch {
        return null;
      } finally {
        refreshInFlight = null;
      }
    })();
  }

  return refreshInFlight;
}

export async function apiFetch<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { params, headers, anonymous, ...restOptions } = options;
  const url = buildUrl(endpoint, params);
  const isAuthRoute = AUTH_ROUTES.some((route) => endpoint.startsWith(route));
  const isFormData =
    typeof FormData !== 'undefined' && restOptions.body instanceof FormData;

  const send = (token: string | null | undefined) => {
    const finalHeaders: Record<string, string> = {
      Accept: 'application/json',
      'X-Client-Platform': CLIENT_PLATFORM,
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(headers as Record<string, string>),
    };
    if (token && !anonymous && !isAuthRoute) {
      finalHeaders.Authorization = `Bearer ${token}`;
    }
    return fetch(url, { ...restOptions, headers: finalHeaders });
  };

  let response: Response;
  try {
    response = await send(sessionStore.get()?.accessToken);
    // Access token do NestJS dura 15 min: renova uma vez e repete a requisição.
    if (
      response.status === 401 &&
      !isAuthRoute &&
      !anonymous &&
      sessionStore.get()?.refreshToken
    ) {
      const newToken = await refreshAccessToken();
      if (newToken) response = await send(newToken);
    }
  } catch (error) {
    throw new ApiError(errorMessage(null, 0), 0, error);
  }

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(errorMessage(body, response.status), response.status, body);
  }

  return unwrapEnvelope<T>(body);
}

function isTokenExpiredOrExpiring(token: string, marginSeconds = 30): boolean {
  try {
    const part = token.split('.')[1];
    if (!part) return false;
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const decoded =
      typeof globalThis.atob === 'function' ? globalThis.atob(padded) : '';
    if (!decoded) return false;
    const payload = JSON.parse(decoded) as { exp?: number };
    if (typeof payload.exp !== 'number') return false;
    return payload.exp * 1000 <= Date.now() + marginSeconds * 1000;
  } catch {
    return false;
  }
}

function sendMultipartXhr(
  url: string,
  method: 'POST' | 'PUT' | 'PATCH',
  formData: FormData,
  token: string | null,
): Promise<{ status: number; body: unknown }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    xhr.timeout = 60_000;
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.setRequestHeader('X-Client-Platform', CLIENT_PLATFORM);
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }

    xhr.onload = () => {
      let parsed: unknown = {};
      try {
        parsed = xhr.responseText ? JSON.parse(xhr.responseText) : {};
      } catch {
        parsed = { message: xhr.responseText };
      }
      resolve({ status: xhr.status, body: parsed });
    };

    xhr.ontimeout = () => {
      reject(
        new ApiError(
          'O servidor demorou para responder ao envio da foto. Tente novamente.',
          0,
          'timeout',
        ),
      );
    };

    xhr.onerror = () => {
      reject(
        new ApiError(
          'Falha de rede ao enviar a imagem. Verifique sua conexão e tente novamente.',
          0,
          xhr.responseText || 'xhr_network_error',
        ),
      );
    };

    xhr.send(formData);
  });
}

/**
 * Upload multipart dedicado: renova o token antes de iniciar o stream (evitando
 * corte TCP por 401 no Android) e usa XMLHttpRequest nativo no mobile.
 */
export async function apiUpload<T>(
  endpoint: string,
  buildFormData: () => Promise<FormData> | FormData,
  method: 'POST' | 'PUT' | 'PATCH' = 'PUT',
): Promise<T> {
  const url = buildUrl(endpoint);
  let token = sessionStore.get()?.accessToken ?? null;

  if (token && isTokenExpiredOrExpiring(token) && sessionStore.get()?.refreshToken) {
    token = (await refreshAccessToken()) ?? token;
  }

  const runOnce = async (authToken: string | null) => {
    const formData = await buildFormData();

    if (Platform.OS === 'web') {
      const headers: Record<string, string> = {
        Accept: 'application/json',
        'X-Client-Platform': CLIENT_PLATFORM,
      };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      let response: Response;
      try {
        response = await fetch(url, { method, headers, body: formData });
      } catch (error) {
        throw new ApiError(errorMessage(null, 0), 0, error);
      }
      const body = await response.json().catch(() => ({}));
      return { status: response.status, body };
    }

    return sendMultipartXhr(url, method, formData, authToken);
  };

  let result = await runOnce(token);

  if (result.status === 401 && sessionStore.get()?.refreshToken) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      result = await runOnce(newToken);
    }
  }

  if (result.status < 200 || result.status >= 300) {
    throw new ApiError(errorMessage(result.body, result.status), result.status, result.body);
  }

  return unwrapEnvelope<T>(result.body);
}