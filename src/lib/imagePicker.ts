import { Platform } from 'react-native';

export interface PickedImage {
  uri: string;
  mimeType: string;
  fileName: string;
  fileSize?: number;
  webFile?: File;
}

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

function normalizePickedAsset(asset: {
  uri: string;
  mimeType?: string | null;
  fileName?: string | null;
  fileSize?: number | null;
}): PickedImage {
  if (asset.fileSize && asset.fileSize > MAX_UPLOAD_BYTES) {
    throw new Error('A imagem escolhida passa de 5 MB. Escolha uma foto menor.');
  }

  const rawMime = (asset.mimeType || '').toLowerCase().trim();
  const mimeType = rawMime.startsWith('image/') ? rawMime : 'image/jpeg';

  const extFromMime = mimeType.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
  const rawName = (asset.fileName || '').trim();
  const hasExt = /\.[a-z0-9]{2,5}$/i.test(rawName);
  const fileName = rawName
    ? hasExt
      ? rawName
      : `${rawName}.${extFromMime}`
    : `perfil-${Date.now()}.${extFromMime}`;

  // Garante prefixo file:// caso o Android devolva caminho absoluto sem esquema.
  const uri =
    asset.uri.startsWith('/') && !asset.uri.startsWith('//')
      ? `file://${asset.uri}`
      : asset.uri;

  return {
    uri,
    mimeType,
    fileName,
    fileSize: asset.fileSize ?? undefined,
  };
}

function pickImageOnWeb(): Promise<PickedImage | null> {
  return new Promise((resolve) => {
    const doc = (globalThis as { document?: Document }).document;
    if (!doc) {
      resolve(null);
      return;
    }

    const input = doc.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.style.display = 'none';

    const cleanup = () => {
      if (input.parentNode) input.parentNode.removeChild(input);
    };

    input.onchange = () => {
      const file = input.files?.[0];
      cleanup();
      if (!file) {
        resolve(null);
        return;
      }
      const uri = URL.createObjectURL(file);
      resolve({
        uri,
        mimeType: file.type || 'image/jpeg',
        fileName: file.name || `perfil-${Date.now()}.jpg`,
        fileSize: file.size,
        webFile: file,
      });
    };

    input.oncancel = () => {
      cleanup();
      resolve(null);
    };

    doc.body.appendChild(input);
    input.click();
  });
}

export async function pickProfileImage(
  source: 'library' | 'camera',
): Promise<PickedImage | null> {
  if (Platform.OS === 'web') {
    return pickImageOnWeb();
  }

  let ImagePicker: typeof import('expo-image-picker');
  try {
    ImagePicker = await import('expo-image-picker');
  } catch {
    throw new Error(
      'Instale o módulo de imagens executando "npx expo install expo-image-picker" e reinicie o app.',
    );
  }

  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      throw new Error('Permita o acesso à câmera nas configurações para tirar uma foto.');
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (result.canceled || !result.assets?.[0]) return null;
    return normalizePickedAsset(result.assets[0]);
  }

  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    throw new Error('Permita o acesso à galeria de fotos para escolher sua foto de perfil.');
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
  });
  if (result.canceled || !result.assets?.[0]) return null;
  return normalizePickedAsset(result.assets[0]);
}