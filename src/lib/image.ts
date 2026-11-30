import { API_URL } from '@/services/api';

const INCOMPATIBLE_EXT = /\.(avif|heic|heif|webp|svg|tiff|tif|bmp|ico)(\?.*)?$/i;

function getApiOrigin(): string {
  return API_URL.replace(/\/suki-doces\/?$/, '').replace(/\/+$/, '');
}

function safeEncodeUrl(url: string): string {
  try {
    return encodeURI(decodeURI(url));
  } catch {
    return url.replace(/ /g, '%20');
  }
}

/** Resolve URLs relativas, protocolo // e espaços sem alterar formato. */
export function getRawImageUrl(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return '';
  let trimmed = raw.trim();
  if (!trimmed) return '';

  if (trimmed.startsWith('//')) {
    trimmed = `https:${trimmed}`;
  } else if (!/^https?:\/\//i.test(trimmed)) {
    const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    trimmed = `${getApiOrigin()}${cleanPath}`;
  }

  if (/^http:\/\/res\.cloudinary\.com/i.test(trimmed)) {
    trimmed = trimmed.replace(/^http:/i, 'https:');
  }

  return safeEncodeUrl(trimmed);
}

/**
 * Normaliza URLs de imagem para renderização nativa no React Native (Android/iOS):
 * - Converte imagens do Cloudinary em formatos que o Android Fresco não decodifica bem
 *   (.avif, .heic, .webp, .svg, etc.) para JPEG em tempo real via transformação f_jpg,q_auto.
 */
export function normalizeImageUrl(raw?: string | null): string {
  const url = getRawImageUrl(raw);
  if (!url) return '';

  if (url.includes('res.cloudinary.com') && url.includes('/image/upload/')) {
    const hasIncompatibleExt = INCOMPATIBLE_EXT.test(url);
    const hasNoExt = !/\.[a-z0-9]{2,5}(\?.*)?$/i.test(url);

    if (hasIncompatibleExt || hasNoExt) {
      let transformed = url;
      if (!transformed.includes('/image/upload/f_')) {
        transformed = transformed.replace(
          '/image/upload/',
          '/image/upload/f_jpg,q_auto,w_800,c_limit/',
        );
      }
      if (hasIncompatibleExt) {
        transformed = transformed.replace(INCOMPATIBLE_EXT, '.jpg$2');
      }
      return transformed;
    }
  }

  return url;
}

export function isValidImageUri(uri?: string | null): boolean {
  return !!uri && /^https?:\/\//i.test(uri.trim());
}
